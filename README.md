# SkillProof

O SkillProof é um projeto de hackathon para certificar habilidades técnicas. A proposta é combinar uma prova teórica, um desafio de código no GitHub do candidato e uma defesa sobre o código entregue. Quem for aprovado recebe um certificado assinado e verificável.

**Estado atual:** já é possível criar uma conta em `/signup` e manter a sessão com cookies. O NestJS persiste contas e sessões no PostgreSQL; o serviço de IA expõe rotas de revisão e defesa. A jornada de certificação ainda não funciona de ponta a ponta.

**Sumário:** [Endpoints da API](#endpoints-da-api-backend) ·
[Arquitetura atual](#arquitetura-atual) ·
[Arquitetura planejada](#arquitetura-planejada-para-a-certificação) ·
[Executar localmente](#executar-localmente) ·
[Testes e CI](#testes-e-ci) ·
[Documentação do projeto](#documentação-do-projeto)

---

## Endpoints da API (backend)

Todas as rotas vivem sob o prefixo `/v1`. Erros seguem RFC 9457
(`application/problem+json`), com `code` estável documentado no Swagger.

| Rota | Método | O que faz |
|---|---|---|
| `/v1/health` | `GET` | Saúde da API, sem autenticação. |
| `/v1/auth/signup` | `POST` | Cria a conta e já retorna `201` com os cookies de sessão definidos. |
| `/v1/auth/login` | `POST` | Autentica e define os cookies de sessão; bloqueia por 15min após 5 erros seguidos. |
| `/v1/auth/refresh` | `POST` | Rotaciona o refresh token e renova os cookies. |
| `/v1/auth/logout` | `POST` | Revoga a sessão atual e limpa os cookies. |
| `/v1/me` | `GET` | Identifica o usuário autenticado pelo cookie `access_token`. |

### Acessar o Swagger

Com a API local rodando (veja "Executar localmente" abaixo), abra
<http://localhost:3001/v1/docs>. A UI reflete o [contrato oficial](backend/contracts/api.openapi.yaml):
exemplos de requisição/resposta, status e `code` de erro por rota. Localmente
dá pra testar as chamadas direto pela UI ("Try it out"); em produção
(`NODE_ENV=production`) o Swagger fica somente leitura, sem envio pela UI.

---

## Arquitetura atual

```mermaid
flowchart LR
    Browser["Navegador"] --> Web["Next.js · frontend"]
    Web -->|"Proxy /api/*: cadastro e sessão"| API["NestJS · backend"]
    API -->|"Prisma: contas e sessões"| DB[("PostgreSQL")]
    Web -->|"Alternativa local via API_URL"| Mock["Prism · mock da API"]
    Spec["backend/contracts/api.openapi.yaml"] -->|"exemplos"| Mock
    Spec -->|"gera tipos no build"| Web
    API -.- Domain["Regras de domínio testadas sem banco"]
    AiSpec["ai/contracts/ai.openapi.yaml"] -->|"gera tipos no build"| AiClient["Cliente de IA no backend"]
    Caller["Cliente HTTP"] -->|"Revisão e defesa"| AI["FastAPI · ai"]
    AI -->|"em execução real"| Claude["Claude"]
```

| Diretório | Responsável | O que existe hoje |
|---|---|---|
| [`frontend/`](frontend/) | Vandilson Brito | Página inicial em português e inglês, tela de cadastro e cliente que tenta renovar a sessão ao receber `401`. O selo demo consulta `GET /v1/config` no servidor Next.js. Veja as [telas de referência](frontend/design/exports/). |
| [`backend/`](backend/) | Caio Seniuk | Saúde (`GET /v1/health`), cadastro, login, refresh e logout em `/v1/auth`. A rota protegida `GET /v1/me` identifica o usuário; ainda não retorna vínculo GitHub, tentativa ou certificado reais. Há regras de domínio testadas para prazos, teoria, envios, notas e assinatura Ed25519. |
| [`ai/`](ai/) | Matheus Costabeber | Serviço sem estado e sem banco. Expõe `GET /healthz`, `POST /v1/review`, `POST /v1/defense/question` e `POST /v1/defense/evaluate`. Os testes usam `FakeLLM`. |

Cada serviço mantém suas dependências e seu lockfile. O [contrato do Nest](backend/contracts/api.openapi.yaml) alimenta o cliente do frontend e o Prism. O [contrato da IA](ai/contracts/ai.openapi.yaml) gera os tipos do [cliente HTTP do backend](backend/src/ai-client/client.ts); as rotas do Nest ainda não o usam. **Uma rota no contrato não significa que ela já está implementada**: por exemplo, hoje o frontend consegue consultar `/v1/config` no mock, mas não no Nest.

## Arquitetura planejada para a certificação

```mermaid
flowchart LR
    Web["Frontend"] -->|"HTTP"| API["NestJS · orquestra a tentativa"]
    API -->|"Prisma: tentativas, notas e certificados"| DB[("PostgreSQL · Neon")]
    API -->|"pg-boss: prazos e jobs"| DB
    API -->|"Octokit: diff, run e artefato do SHA"| GH["GitHub · repositório do candidato"]
    GH -->|"webhook de push"| API
    API -->|"código e respostas"| AI["FastAPI · revisão e defesa"]
    AI -->|"chamada ao modelo"| Claude["Claude"]
```

Só o Nest acessa o banco. Também caberá a ele executar a fila. Para julgar um envio, ele consultará o run de `.github/workflows/grade.yml` e o artefato `skillproof-results` no SHA avaliado; uma nota enviada pelo candidato não será aceita. A IA avaliará o conteúdo, mas não gravará resultados nem emitirá certificados.

A fila, a integração com o GitHub e o deploy no Azure Container Apps continuam no [desenho da solução](.specs/features/certification-platform/design.md). As pastas `content/`, `templates/` e `infra/` ainda não fazem parte do repositório.

### Diagrama de contêineres (C4 · nível 2)

Na implantação planejada para a demo, frontend e API terão acesso público. A IA terá um endereço interno: só o backend poderá chamá-la. O pg-boss rodará no processo do NestJS, sem um contêiner separado para a fila.

```mermaid
flowchart LR
    User["Candidato ou verificador"]
    GitHub["GitHub"]
    Anthropic["API da Anthropic"]

    subgraph SkillProof["SkillProof"]
        subgraph Azure["Azure Container Apps · demo"]
            Web["frontend · Next.js<br/>Interface pública"]
            API["backend · NestJS + pg-boss<br/>API pública, regras e jobs"]
            AI["ai · FastAPI<br/>Serviço interno, sem estado"]
        end
        DB[("PostgreSQL no Neon<br/>Tentativas, certificados e fila")]
    end

    User -->|"HTTPS"| Web
    Web -->|"API REST"| API
    GitHub -->|"Webhook HTTPS"| API
    API -->|"Consulta runs e artefatos"| GitHub
    API -->|"SQL"| DB
    API -->|"HTTP interno: revisão e defesa"| AI
    AI -->|"HTTPS: inferência"| Anthropic
```

---

## Executar localmente

Use Node.js 24 LTS, pnpm 12.16.1, Python 3.12 ou superior e `uv`. Instale as dependências a partir da raiz:

```bash
pnpm --dir frontend install --frozen-lockfile
pnpm --dir backend install --frozen-lockfile
(cd ai && uv sync --frozen)
```

**Para abrir o frontend com o contrato simulado**, execute cada comando em um terminal e acesse <http://localhost:3000>:

```bash
# Terminal 1: mock do contrato em http://127.0.0.1:4010
pnpm mock:api

# Terminal 2: frontend apontando para o mock
API_URL=http://127.0.0.1:4010 pnpm --dir frontend dev
```

**Para usar o Nest real**, você precisa de Docker com Compose. A rota de saúde é pública, mas a API abre conexão com o banco ao iniciar e exige `JWT_SECRET` e `FRONTEND_ORIGIN`. A partir da raiz, prepare o ambiente local:

```bash
cd backend
cp -n .env.example .env
docker compose up -d postgres-dev
# Quando o Postgres aceitar conexões:
pnpm exec prisma migrate deploy
pnpm build
node --env-file=.env dist/main.js
```

O exemplo usa `skillproof_dev` na porta `5432`; se já tiver um `.env`, confira o destino antes de aplicar as migrations. Em outro terminal, na raiz, verifique `curl http://localhost:3001/v1/health` e rode `API_URL=http://localhost:3001 pnpm --dir frontend dev`. Abra <http://localhost:3000/signup> para criar uma conta sem o Prism.

**Para executar a IA**, rode `pnpm --dir ai dev` na raiz e consulte `curl http://localhost:8000/healthz`. As chamadas reais de revisão e defesa exigem `ANTHROPIC_API_KEY` e o modelo da rota (`REVIEW_MODEL`, `INTERVIEW_MODEL` ou `EVALUATE_MODEL`). A suíte de testes não chama a API paga.

---

## Testes e CI

Os testes unitários do Nest não precisam de banco: `pnpm --dir backend exec vitest run --project unit`. Os e2e **apagam dados**: use um PostgreSQL exclusivo, nunca o banco de desenvolvimento ou produção. Com o `.env` local preparado como acima, execute a partir da raiz:

```bash
cd backend
docker compose up -d postgres-e2e
# Quando o Postgres de teste aceitar conexões na porta 5433:
export DATABASE_URL_E2E=postgresql://skillproof:skillproof@localhost:5433/skillproof_e2e
DATABASE_URL="$DATABASE_URL_E2E" DATABASE_URL_UNPOOLED="$DATABASE_URL_E2E" pnpm exec prisma migrate deploy
pnpm test
```

Na raiz, `pnpm build`, `pnpm typecheck`, `pnpm lint` e `pnpm test` percorrem os três serviços. No GitHub Actions, cada serviço tem seu workflow: [frontend](.github/workflows/ci-web.yml), [NestJS](.github/workflows/ci-backend.yml) e [IA](.github/workflows/ci-ai.yml). O CI do Nest aplica as migrations em um PostgreSQL descartável antes de rodar os testes unitários e e2e.

---

## Documentação do projeto

- [Resumo do produto](docs/prd.md) e [requisitos da certificação](.specs/features/certification-platform/spec.md).
- [Decisões de arquitetura e handoff](.specs/STATE.md) e [plano de tarefas](.specs/features/certification-platform/tasks.md).
- [Guia dos contratos, exemplos e mock](backend/contracts/README.md) e [convenções do repositório](CLAUDE.md).
