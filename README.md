# SkillProof

> Certificação técnica com IA: teoria, desafio de código no GitHub do candidato e defesa de autoria, com certificado assinado e verificável.

[![CI backend](https://github.com/ProgramadoresSemPatria/SkillProof/actions/workflows/ci-backend.yml/badge.svg?branch=develop)](https://github.com/ProgramadoresSemPatria/SkillProof/actions/workflows/ci-backend.yml)
[![CI frontend](https://github.com/ProgramadoresSemPatria/SkillProof/actions/workflows/ci-web.yml/badge.svg?branch=develop)](https://github.com/ProgramadoresSemPatria/SkillProof/actions/workflows/ci-web.yml)
[![CI ai](https://github.com/ProgramadoresSemPatria/SkillProof/actions/workflows/ci-ai.yml/badge.svg?branch=develop)](https://github.com/ProgramadoresSemPatria/SkillProof/actions/workflows/ci-ai.yml)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.166-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white)
![Claude](https://img.shields.io/badge/Claude-Anthropic_SDK-D97757?logo=anthropic&logoColor=white)
![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1-6BA539?logo=openapiinitiative&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-12-F69220?logo=pnpm&logoColor=white)
![uv](https://img.shields.io/badge/uv-Python-DE5FE9?logo=uv&logoColor=white)

**Estado:** a jornada inteira roda no backend: cadastro, sessão, vínculo com o GitHub, teoria, desafio de código (repositório do candidato, webhook e nota do `grade.yml`), análise, defesa, resultado, certificado, verificação pública e painel do admin. Ainda **planejados**: exportar o certificado como Open Badges 3.0 (AD-013) e o deploy (Azure Container Apps e Neon). Veja [Estado das rotas](#estado-das-rotas).

<details>
<summary>Sumário</summary>

<!-- toc -->

- [Recursos](#recursos)
- [Ferramentas](#ferramentas)
- [Como a certificação funciona](#como-a-certificação-funciona)
- [Arquitetura](#arquitetura)
  - [Hoje](#hoje)
  - [Contêineres na demo (C4, nível 2)](#contêineres-na-demo-c4-nível-2)
  - [Uma tentativa por dentro](#uma-tentativa-por-dentro)
- [Modo demo](#modo-demo)
- [Executar localmente](#executar-localmente)
  - [Frontend com o contrato simulado](#frontend-com-o-contrato-simulado)
  - [Backend de verdade](#backend-de-verdade)
  - [Serviço de IA](#serviço-de-ia)
  - [Admin e certificado de demonstração](#admin-e-certificado-de-demonstração)
- [Usar a API](#usar-a-api)
  - [Criar conta e abrir sessão](#criar-conta-e-abrir-sessão)
  - [Começar uma tentativa](#começar-uma-tentativa)
  - [Verificar um certificado](#verificar-um-certificado)
  - [Chamar o serviço de IA](#chamar-o-serviço-de-ia)
- [Estado das rotas](#estado-das-rotas)
- [Variáveis de ambiente do backend](#variáveis-de-ambiente-do-backend)
- [Testes e CI](#testes-e-ci)
- [Regras do projeto](#regras-do-projeto)
- [Documentação](#documentação)

<!-- tocstop -->

</details>

## Recursos

- Três trilhas: **AI Engineer**, **Full Stack** e **Data Engineer**, com enunciado e rubrica em [`content/`](content/) e template de repositório em [`templates/`](templates/); o banco de questões da teoria fica num repositório privado
- Teoria com 15 questões sorteadas, 3 minutos por questão contados no servidor e alternativas embaralhadas; o gabarito nunca sai da API
- Desafio de código em 3 etapas num repositório do próprio candidato, criado de um template com webhook; a nota vem **só** do GitHub Actions (`grade.yml`) no SHA avaliado, e um diff fora dos arquivos permitidos da etapa recusa o envio
- Revisão do código e defesa oral com Claude: perguntas de vários tipos sobre o próprio código (rastrear, contrafactual, decisão) e avaliação com rubrica fixa
- Teto de custo de IA por tentativa (`LLM_COST_CEILING_USD`, padrão US$ 0,15): ao estourar, a tentativa pausa com alerta ao admin, sem reprovar
- Falhas externas (GitHub, IA) repetem 3 vezes com espera de 2 s, 8 s e 32 s e depois pausam a tentativa; nada disso reprova o candidato
- Certificado com código não sequencial, payload canônico (RFC 8785) assinado com Ed25519, PDF com QR code, página pública de verificação e botão "Adicionar ao LinkedIn"
- Sinais de integridade (troca de aba, resposta rápida depois de voltar) só para o admin; nunca entram na nota nem na verificação pública
- Painel do admin: lista e detalhe das tentativas, retomar uma tentativa pausada, zerar a carência e revogar certificados
- [Modo demo](#modo-demo) para testar o fluxo inteiro à mão e ver o certificado
- Interface em português e inglês, com tema escuro (padrão) e claro e visual Liquid Glass; erros da API saem como códigos estáveis (`EMAIL_TAKEN`, `LOGIN_LOCKED`…) e a tradução fica no frontend

## Ferramentas

<table>
<tbody valign=top align=left>
<tr><th>

[`frontend/`](frontend/)

</th><td width=100%>

**Next.js 16 · React 19 · Tailwind CSS 4 · next-intl · Liquid Glass UI (`@ui-sdk`) · GSAP · openapi-fetch · Vitest**

Landing, login e cadastro, dashboard, teoria, desafio, análise, defesa, resultado, certificado, verificação pública e painel do admin. Os tipos do cliente HTTP são gerados do [contrato da API](backend/contracts/api.openapi.yaml), e o [Prism](https://github.com/stoplightio/prism) serve os exemplos do contrato como mock. O servidor Next.js repassa `/api/*` para o backend (`API_URL`). Responsável: Vandilson Brito.

</td></tr>
<tr><th>

[`backend/`](backend/)

</th><td>

**NestJS 12 · Prisma 6 · PostgreSQL 17 · pg-boss · Argon2id · PDFKit · Vitest · nock**

Único serviço que lê e grava no banco e que roda a fila (pg-boss, dentro do processo do Nest). Orquestra a tentativa, fala com o GitHub e chama o serviço de IA pelo cliente gerado do [contrato da IA](ai/contracts/ai.openapi.yaml). Responsável: Caio Seniuk.

</td></tr>
<tr><th>

[`ai/`](ai/)

</th><td>

**FastAPI · Pydantic · SDK `anthropic` · uv · pytest · ruff · mypy**

Revisão do código e defesa oral (pergunta e avaliação). Sem estado e sem banco: tudo chega na requisição. Os testes usam um `FakeLLM` e nunca chamam a API paga. Responsável: Matheus Costabeber.

</td></tr>
<tr><th>

Infra e CI

</th><td>

**GitHub Actions · Docker Compose · Azure Container Apps (planejado) · Neon (planejado)**

Um workflow de CI por serviço e um Dockerfile por serviço em [`infra/docker/`](infra/docker/). Localmente, o Docker Compose sobe um Postgres de dev e outro só para os testes e2e.

</td></tr>
</tbody>
</table>

Cada serviço tem suas dependências e seu lockfile (AD-007). Use **pnpm 12** nos apps TypeScript e **uv** no `ai`. A raiz tem só atalhos (`pnpm dev`, `build`, `typecheck`, `lint`, `test`).

## Como a certificação funciona

```mermaid
stateDiagram-v2
    direction LR
    [*] --> THEORY: POST /v1/attempts
    THEORY --> CHALLENGE: teoria >= 60
    CHALLENGE --> ANALYZING: 3 etapas aceitas
    ANALYZING --> DEFENSE: desafio >= 60
    DEFENSE --> EVALUATING: última resposta
    EVALUATING --> APPROVED: final >= 70
    EVALUATING --> FAILED: abaixo de 60 na 2ª vez
    THEORY --> FAILED: 2ª reprovação
    ANALYZING --> PAUSED: falha externa ou teto de custo
    EVALUATING --> PAUSED: falha externa ou teto de custo
    PAUSED --> ANALYZING: admin retoma
    PAUSED --> EVALUATING: admin retoma
    APPROVED --> [*]: certificado emitido
```

| Etapa | Peso | O que conta |
|---|---|---|
| Teoria | 20% | 15 questões sorteadas de um banco versionado com pelo menos 40 por trilha |
| Desafio | 40% | até 60 pontos dos testes (20 por etapa, do GitHub Actions) e até 40 da revisão da IA |
| Defesa | 40% | 6 perguntas (3 no modo demo) avaliadas em 5 critérios: 25/25/20/15/15; entre elas há pergunta de rastrear a execução, contrafactual e de decisão (DEF-15) |

Aprova com nota final **70 ou mais** e nenhuma etapa abaixo de 60. Cada etapa pode ser feita até duas vezes; a reprovação final abre uma carência de 3 dias (zero no [modo demo](#modo-demo)). Todos os prazos são do servidor e vêm de `config.timing()`.

## Arquitetura

### Hoje

```mermaid
flowchart LR
    Browser["Navegador"] --> Web["frontend · Next.js"]
    Web -->|"proxy /api/*"| API["backend · NestJS"]
    API -->|"Prisma"| DB[("PostgreSQL")]
    API -->|"pg-boss: prazos, análise,<br/>defesa, resultado, certificado"| DB
    API -->|"OAuth, cria o repositório<br/>do template, lê runs e artefatos"| GH["GitHub"]
    GH -->|"webhook de push"| API
    API -->|"cliente gerado<br/>revisão e defesa"| AI["ai · FastAPI"]
    AI -->|"SDK anthropic"| Claude["Claude"]
    Web -.->|"alternativa local (API_URL)"| Mock["Prism · mock"]
    Spec["api.openapi.yaml"] -->|"tipos"| Web
    Spec -->|"exemplos"| Mock
    AiSpec["ai.openapi.yaml"] -->|"tipos"| API
```

A ponte com o repositório do candidato funciona assim: o backend cria o repositório a partir do template da trilha com o token do candidato, instala o webhook e, a cada push em `POST /webhooks/github` (HMAC por repositório), confere o run de `.github/workflows/grade.yml` e o artefato `skillproof-results` no SHA avaliado. Em dev, sem túnel, o GitHub recusa o webhook em `localhost`: a provisão o pula e o envio usa o SHA da branch.

### Contêineres na demo (C4, nível 2)

No alvo de deploy (ainda não publicado), frontend e API ficam públicos; a IA tem endereço interno e só o backend a alcança. O pg-boss roda no processo do Nest, sem contêiner próprio.

```mermaid
flowchart LR
    User["Candidato, admin ou verificador"]
    GitHub["GitHub<br/>repositório do candidato"]
    Anthropic["API da Anthropic"]

    subgraph SkillProof["SkillProof"]
        subgraph Azure["Azure Container Apps"]
            Web["frontend · Next.js<br/>interface pública"]
            API["backend · NestJS + pg-boss<br/>API pública, regras e fila"]
            AI["ai · FastAPI<br/>interno, sem estado"]
        end
        DB[("PostgreSQL no Neon<br/>tentativas, certificados e fila")]
    end

    User -->|"HTTPS"| Web
    Web -->|"API REST"| API
    GitHub -->|"webhook de push"| API
    API -->|"OAuth, runs e artefatos"| GitHub
    API -->|"SQL"| DB
    API -->|"HTTP interno"| AI
    AI -->|"HTTPS"| Anthropic
```

### Uma tentativa por dentro

```mermaid
sequenceDiagram
    autonumber
    participant C as Candidato
    participant W as frontend
    participant A as backend
    participant Q as pg-boss
    participant I as ai
    participant G as GitHub

    C->>W: escolhe a trilha
    W->>A: POST /v1/attempts
    A->>Q: agenda o prazo de cada questão
    C->>A: responde a teoria (uma por vez)
    Note over C,G: desafio: push no repositório do candidato, 3 etapas
    G-->>A: webhook + run do grade.yml no SHA
    A->>Q: analysis.run
    Q->>I: POST /v1/review (código, testes, rubrica)
    I-->>A: nota 0-40, citações, pontos de investigação
    loop 6 perguntas
        A->>I: POST /v1/defense/question
        C->>A: POST /v1/attempts/current/defense/answer
    end
    A->>I: POST /v1/defense/evaluate
    A->>Q: results.finalize e certificates.issue
    A-->>C: certificado assinado e /verify/{código}
```

## Modo demo

`DEMO_MODE=true` serve para testar o fluxo inteiro à mão e ver o certificado (AD-012):

- **Sem limite de tempo** em teoria, desafio e defesa (na prática, 1 ano) e carência zero
- **5 questões** na teoria e **3 perguntas** na defesa
- **Desafio fácil** de [`content/demo/`](content/demo/), em 3 etapas, no repositório criado de `skillproof-template-demo` ([`templates/demo/`](templates/demo/)); esse repositório abre uma issue com a etapa 1 e comenta nela o resultado dos testes e a próxima etapa, como no GitHub Skills. A issue só orienta: a nota continua vindo do `grade.yml` (AD-003)
- **IA real:** revisão e defesa continuam no serviço `ai` e pedem `ANTHROPIC_API_KEY`

Ligar o modo troca o desafio de toda tentativa: use uma conta nova, porque as tentativas criadas antes não acham a variante. O web mostra um aviso de modo demo.

## Executar localmente

Pré-requisitos: **Node.js 22+**, **pnpm 12.16.1**, **Python 3.12+** e **uv**; **Docker com Compose** para o backend de verdade.

```bash
pnpm --dir frontend install --frozen-lockfile
pnpm --dir backend install --frozen-lockfile
(cd ai && uv sync --frozen)
```

<table>
<tbody valign=top align=left>
<tr><th>

Só a interface

</th><td width=100%>

O mock do Prism responde com os exemplos do contrato. Não precisa de banco nem de chaves.

</td></tr>
<tr><th>

Backend de verdade

</th><td>

Postgres no Docker, migrations do Prisma e as variáveis do [`.env.example`](backend/.env.example).

</td></tr>
<tr><th>

Serviço de IA

</th><td>

`GET /healthz` sobe sem chave. Revisão e defesa reais pedem `ANTHROPIC_API_KEY` e o modelo de cada rota.

</td></tr>
</tbody>
</table>

### Frontend com o contrato simulado

```bash
# Terminal 1: mock do contrato em http://127.0.0.1:4010
pnpm mock:api

# Terminal 2: frontend apontando para o mock
API_URL=http://127.0.0.1:4010 pnpm --dir frontend dev
```

Abra <http://localhost:3000>. O mock escolhe o exemplo nomeado pelo header `Prefer: example=<nome>` (por exemplo, `tentativa-pausada`).

### Backend de verdade

```bash
cd backend
cp -n .env.example .env
docker compose up -d postgres-dev
# Quando o Postgres aceitar conexões na porta 5432:
pnpm exec prisma migrate deploy
pnpm build
node --env-file=.env dist/main.js
```

Para a teoria funcionar, carregue o conteúdo com `pnpm content:sync <pasta>`: ele exige `questions.yaml` (40+ questões) em cada trilha, e essas questões vêm do repositório privado. O formato está em [`content/_example/questions.yaml`](content/_example/questions.yaml).

Sem argumento, `pnpm content:sync` lê a pasta `content/` e também valida `content/demo` (que não tem `questions.yaml`).

A API sobe em <http://localhost:3001>; o Swagger fica em <http://localhost:3001/v1/docs> e reflete o [contrato oficial](backend/contracts/api.openapi.yaml). Em produção (`NODE_ENV=production`) o Swagger é só leitura.

Em outro terminal, na raiz:

```bash
curl http://localhost:3001/v1/health
API_URL=http://localhost:3001 pnpm --dir frontend dev
```

### Serviço de IA

```bash
pnpm --dir ai dev                  # uvicorn em http://localhost:8000
curl http://localhost:8000/healthz # {"status":"ok"}
```

Os modelos nunca ficam no código: vêm de `REVIEW_MODEL`, `INTERVIEW_MODEL` e `EVALUATE_MODEL`.

### Admin e certificado de demonstração

```bash
cd backend
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='uma-senha-forte' pnpm seed   # cria o admin do ambiente
pnpm seed:demo-certificate                                                    # só em ambiente local
```

O segundo comando cria uma pessoa fictícia que passou pelas três etapas e emite o certificado pelo caminho real (a senha é sorteada e aparece uma vez), para ver a página de verificação e o PDF sem refazer o fluxo.

## Estado das rotas

| Área | Rotas | Estado |
|---|---|---|
| Saúde e configuração | `GET /v1/health`, `GET /v1/config` | ✅ |
| Conta e sessão | `POST /v1/auth/signup`, `login`, `refresh`, `logout`, `GET /v1/me` | ✅ |
| GitHub | `GET /v1/github/connect`, `GET /v1/github/callback` | ✅ |
| Tentativa | `POST /v1/attempts`, `GET /v1/attempts/current` | ✅ |
| Teoria | `POST …/theory/start`, `GET …/theory`, `POST …/theory/answer` | ✅ |
| Desafio | `GET …/challenge`, `POST …/challenge/start`, `retry-provision`, `steps/{n}/submit`, `finish` | ✅ |
| Webhook do GitHub | `POST /webhooks/github` | ✅ |
| Análise | `GET …/analysis` | ✅ |
| Defesa | `GET …/defense`, `POST …/defense/start`, `POST …/defense/answer` | ✅ |
| Sinais de integridade | `POST …/signals` | ✅ |
| Resultado | `GET …/result` | ✅ |
| Certificados | `GET /v1/certificates/{code}/pdf`, `GET /.well-known/skillproof-signing-key` | ✅ |
| Certificados do usuário | `GET /v1/certificates/mine` | ✅ |
| Verificação pública | `GET /v1/verify/{code}` | ✅ |
| Admin | `GET /v1/admin/attempts`, `GET …/{id}`, `POST …/{id}/resume`, `POST /v1/admin/certificates/{code}/revoke`, `POST /v1/admin/users/{id}/reset-cooldown` | ✅ |

`…` = `/v1/attempts/current`. Todas as rotas do contrato têm controller no Nest. A exportação Open Badges 3.0 (AD-013) ainda não tem rota nem contrato.

## Variáveis de ambiente do backend

O modelo completo, com comentários, está em [`backend/.env.example`](backend/.env.example). No `ai`, as variáveis são `ANTHROPIC_API_KEY`, `REVIEW_MODEL`, `INTERVIEW_MODEL` e `EVALUATE_MODEL`.

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `DATABASE_URL` / `DATABASE_URL_UNPOOLED` | sim | Postgres da API; a sem pooler serve às migrations e ao pg-boss |
| `DATABASE_URL_E2E` | nos e2e | banco exclusivo dos testes e2e, que apagam dados |
| `JWT_SECRET`, `FRONTEND_ORIGIN` | sim | assinatura do access token e origem aceita pelo CORS |
| `COOKIE_SECURE` | não | `true` em produção (HTTPS) |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL` | sim | OAuth App do GitHub |
| `GITHUB_TOKEN_KEY` | sim | chave AES-256-GCM do token do candidato (`openssl rand -base64 32`) |
| `AI_SERVICE_URL` | sim | endereço interno do `ai` |
| `LLM_COST_CEILING_USD` | não | teto de custo de IA por tentativa; padrão `0.15` |
| `CERT_SIGNING_KEY`, `CERT_SIGNING_KEY_ID` | sim | chave Ed25519 (PKCS#8 em base64) e o id dela; produção recusa a chave de dev |
| `CHALLENGE_TEMPLATE_OWNER` | não | conta dona dos repositórios `skillproof-template-<trilha>` (AD-009); padrão `matheuscostabeber` |
| `PUBLIC_API_URL` | em produção | origem pública da API, para onde o GitHub entrega o webhook; padrão `http://localhost:<PORT>`, e produção recusa `localhost` |
| `DEMO_MODE` | não | [modo demo](#modo-demo): sem limite de tempo, 5 questões de teoria, 3 perguntas na defesa, desafio fácil e carência zero |
| `PORT` | não | porta da API; padrão `3001` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | só no `pnpm seed` | admin do ambiente; nunca no código |

Trocar `CERT_SIGNING_KEY_ID` faz os certificados antigos aparecerem com assinatura inválida: não há rotação de chave.

## Testes e CI

| Serviço | Comando | O que roda |
|---|---|---|
| frontend | `pnpm --dir frontend test` | Vitest e Testing Library |
| backend | `pnpm --dir backend exec vitest run --project unit` | regras de domínio, sem banco |
| backend | `pnpm --dir backend test` | unit e e2e (Postgres real, GitHub e IA simulados com nock) |
| ai | `pnpm --dir ai test` | pytest com `FakeLLM`, mais o teste que compara o OpenAPI com o contrato |

Os e2e **apagam dados**: use só o Postgres exclusivo de teste, nunca o de dev ou produção.

```bash
cd backend
docker compose up -d postgres-e2e
export DATABASE_URL_E2E=postgresql://skillproof:skillproof@localhost:5433/skillproof_e2e
DATABASE_URL="$DATABASE_URL_E2E" DATABASE_URL_UNPOOLED="$DATABASE_URL_E2E" pnpm exec prisma migrate deploy
pnpm test
```

Na raiz, `pnpm build`, `pnpm typecheck`, `pnpm lint` e `pnpm test` percorrem os três serviços. No GitHub Actions, cada serviço tem seu workflow ([frontend](.github/workflows/ci-web.yml), [backend](.github/workflows/ci-backend.yml), [ai](.github/workflows/ci-ai.yml)), disparado em pull requests para `develop` e `main`.

## Regras do projeto

- **Só o backend** lê e grava no Postgres e roda a fila; o `ai` não guarda estado (AD-008).
- **Contrato primeiro:** toda mudança de API começa em [`api.openapi.yaml`](backend/contracts/api.openapi.yaml) ou [`ai.openapi.yaml`](ai/contracts/ai.openapi.yaml), depois os clientes gerados, depois o código. Tipos gerados nunca são editados à mão.
- **A nota do desafio vem só da API do GitHub** (AD-003): o run do `grade.yml` no SHA avaliado e o artefato `skillproof-results`. Um diff fora dos arquivos permitidos da etapa recusa o envio.
- **Branches** saem de `develop` (`feat/…`, `fix/…`, `docs/…`, `chore/…`) e os PRs vão para `develop`; o push na `main` dispara o deploy.
- **Commits** em Conventional Commits, em português e no infinitivo: `fix(api): pausar sem retry quando o ai responde 413`.

As regras completas estão no [CLAUDE.md](CLAUDE.md).

## Documentação

- [Resumo do produto](docs/prd.md) e [requisitos da certificação](docs/specs/features/certification-platform/spec.md)
- [Desenho da solução](docs/specs/features/certification-platform/design.md) e [plano de tarefas](docs/specs/features/certification-platform/tasks.md)
- [Decisões de arquitetura e handoff](docs/specs/STATE.md)
- [Guia dos contratos, exemplos e mock](backend/contracts/README.md)
- [Templates dos repositórios dos candidatos](templates/README.md)
- [Imagens Docker](infra/docker/) (`api`, `web` e `ai`; o contexto de build é a raiz do repositório)
- [Telas de referência](frontend/design/exports/)
