# SkillProof

O SkillProof é um projeto de hackathon para certificar habilidades técnicas. A proposta é combinar uma prova teórica, um desafio de código no GitHub do candidato e uma defesa sobre o código entregue. Quem for aprovado recebe um certificado assinado e verificável.

**Estado atual:** os três serviços já rodam separadamente. Há uma página inicial, regras de avaliação testadas no NestJS e rotas de revisão e defesa na IA. A jornada de certificação ainda não funciona de ponta a ponta.

## Arquitetura atual

```mermaid
flowchart LR
    Browser["Navegador"] --> Web["Next.js · frontend"]
    Web -->|"GET /v1/config em desenvolvimento"| Mock["Prism · mock da API"]
    Spec["backend/contracts/api.openapi.yaml"] -->|"exemplos"| Mock
    Spec -->|"gera tipos no build"| Web
    Probe["Consulta de saúde"] -->|"GET /v1/health"| API["NestJS · backend"]
    API -.- Domain["Regras de domínio testadas sem banco"]
    AiSpec["ai/contracts/ai.openapi.yaml"] -->|"gera tipos no build"| AiClient["Cliente de IA no backend"]
    Caller["Cliente HTTP"] -->|"Revisão e defesa"| AI["FastAPI · ai"]
    AI -->|"em execução real"| Claude["Claude"]
```

| Diretório | Responsável | O que existe hoje |
|---|---|---|
| [`frontend/`](frontend/) | Vandilson Brito | Página inicial em português e inglês, componentes e [telas de referência](frontend/design/exports/). O selo de modo demo consulta `GET /v1/config` no servidor Next.js quando `API_URL` está definida. |
| [`backend/`](backend/) | Caio Seniuk | `GET /v1/health` e funções de domínio para tentativas, prazos, teoria, julgamento de envios, notas e assinatura Ed25519. Essas funções ainda não são uma API completa de certificação. |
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

Só o Nest acessará o banco e executará a fila. Para julgar um envio, ele consultará o run de `.github/workflows/grade.yml` e o artefato `skillproof-results` no SHA avaliado; uma nota enviada pelo candidato não será aceita. A IA avaliará o conteúdo, mas não gravará resultados nem emitirá certificados.

PostgreSQL, fila, integração com o GitHub e deploy no Azure Container Apps fazem parte do [desenho da solução](.specs/features/certification-platform/design.md). As pastas `content/`, `templates/` e `infra/` ainda não fazem parte do repositório.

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

**Para executar os serviços reais**, use um terminal para cada um. O endpoint de saúde não exige banco nem credenciais:

| Serviço | Comando na raiz | Verificação |
|---|---|---|
| NestJS | `pnpm --dir backend start:dev` | `curl http://localhost:3001/v1/health` |
| FastAPI | `pnpm --dir ai dev` | `curl http://localhost:8000/healthz` |

As chamadas reais de revisão e defesa exigem `ANTHROPIC_API_KEY` e o modelo da rota (`REVIEW_MODEL`, `INTERVIEW_MODEL` ou `EVALUATE_MODEL`). A suíte de testes não chama a API paga.

Na raiz, `pnpm build`, `pnpm typecheck`, `pnpm lint` e `pnpm test` percorrem os três serviços. Para testar só um, use `pnpm --dir backend test`, `pnpm --dir frontend test` ou `(cd ai && uv run --frozen pytest)`. O [workflow de CI atual](.github/workflows/ci-web.yml) cobre o frontend.

## Documentação do projeto

- [Resumo do produto](docs/prd.md) e [requisitos da certificação](.specs/features/certification-platform/spec.md).
- [Decisões de arquitetura e handoff](.specs/STATE.md) e [plano de tarefas](.specs/features/certification-platform/tasks.md).
- [Guia dos contratos, exemplos e mock](backend/contracts/README.md) e [convenções do repositório](CLAUDE.md).
