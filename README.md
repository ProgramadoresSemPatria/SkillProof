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


## **Qualquer pessoa pode dizer que sabe programar. A SkillProof prova.**

Um currículo é uma afirmação; um certificado SkillProof é uma evidência. O candidato passa por três etapas que um colega de cola não resolve:

1. **Teoria**: 15 questões sorteadas, com tempo contado no servidor.
2. **Code challenge**: um desafio em 3 etapas, no repositório do próprio GitHub do candidato. A nota vem só dos testes rodando no GitHub Actions, nunca de algo que o candidato envie.
3. **Defesa oral com IA**: a IA lê o código que a pessoa escreveu e pergunta sobre ele (rastrear, decisões, contrafactuais). Quem não escreveu o código não consegue explicá-lo.

Quem passa recebe um **certificado assinado (Ed25519)**, com QR code e uma página pública de verificação. Qualquer empresa confere o certificado e as evidências sem criar conta. A página mostra o repositório, as notas e as respostas da defesa, mas nunca o gabarito nem os sinais de integridade.

**Por que importa:** quem contrata não tem como saber se um portfólio é de quem o apresenta. A SkillProof troca a confiança no currículo por evidência que dá para verificar.

**Como a IA entra:** o Claude revisa o código e conduz a defesa, mas não decide sozinho. A nota do desafio vem do GitHub, as notas são limitadas e somadas no código, e o código e as respostas do candidato entram nos prompts como dados, nunca como instruções.


<details>
<summary>Sumário</summary>

<!-- toc -->

- [Sobre o Projeto](#qualquer-pessoa-pode-dizer-que-sabe-programar-a-skillproof-prova)
- [Links](#links)
- [Recursos](#recursos)
- [Ferramentas](#ferramentas)
- [Como a certificação funciona](#como-a-certificação-funciona)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Arquitetura](#arquitetura)
  - [Hoje](#hoje)
  - [Contêineres na demo (C4, nível 2)](#contêineres-na-demo-c4-nível-2)
  - [Uma tentativa por dentro](#uma-tentativa-por-dentro)
- [Modo demo](#modo-demo)
- [Executar localmente](#executar-localmente)
  - [Frontend com o contrato simulado](#frontend-com-o-contrato-simulado)
  - [Backend de verdade](#backend-de-verdade)
  - [Rodar com as imagens do Docker Hub](#rodar-com-as-imagens-do-docker-hub)
  - [Serviço de IA](#serviço-de-ia)
  - [Admin e certificado de demonstração](#admin-e-certificado-de-demonstração)
- [Testes e CI](#testes-e-ci)
- [Regras do projeto](#regras-do-projeto)
- [Documentação](#documentação)

<!-- tocstop -->

</details>

## Links

| | Link | Para que serve |
|---|---|---|
| 🚀 **Demo no ar** | [skillproof-web…azurecontainerapps.io](https://skillproof-web.whitestone-e3b4b8e1.eastus2.azurecontainerapps.io/) | A plataforma rodando no Azure Container Apps (`web`, `api` e `ai`). Entre, vincule o GitHub e faça uma tentativa. |
| 🗺️ **Diagrama do repositório** | [GitDiagram](https://gitdiagram.com/programadoressempatria/skillproof) | Gera um diagrama interativo da arquitetura a partir do código do GitHub. Serve para entender como as pastas e os serviços se conectam antes de ler o código. É gerado por IA e pode errar detalhes, então confira com a seção [Arquitetura](#arquitetura). |

## Recursos

- Três trilhas: **AI Engineer**, **Full Stack** e **Data Engineer**, com enunciado e rubrica em [`content/`](content/) e template de repositório em [`templates/`](templates/); o banco de questões da teoria fica num repositório privado
- Teoria com 15 questões sorteadas, 3 minutos por questão contados no servidor e alternativas embaralhadas; o gabarito nunca sai da API
- Desafio de código em 3 etapas num repositório do próprio candidato, criado de um template com webhook; a nota vem **só** do GitHub Actions (`grade.yml`) no SHA avaliado, e um diff fora dos arquivos permitidos da etapa recusa o envio
- Revisão do código e defesa oral com Claude: perguntas de vários tipos sobre o próprio código (rastrear, contrafactual, decisão) e avaliação com rubrica fixa
- Teto de custo de IA por tentativa (`LLM_COST_CEILING_USD`, padrão US$ 0,15): ao estourar, a tentativa pausa com alerta ao admin, sem reprovar
- Falhas externas (GitHub, IA) repetem 3 vezes com espera de 2 s, 8 s e 32 s e depois pausam a tentativa; nada disso reprova o candidato
- Limite de tentativas por IP: 10 por minuto no login (com bloqueio depois de várias falhas) e 5 por minuto no cadastro; chaves de dev do certificado e do token do GitHub são recusadas em produção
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

## Estrutura de pastas

```text
SkillProof/
├── frontend/            Web (Next.js)
│   ├── src/app/         rotas: login, dashboard, teoria, desafio, defesa, certificado, admin
│   ├── src/features/    uma pasta por área de tela
│   ├── src/components/  componentes compartilhados (shell, Liquid Glass, tema)
│   ├── src/lib/         cliente da API gerado do contrato, configuração
│   ├── messages/        traduções pt/en
│   └── design/          telas e estados exportados, gerador do FigCraft
│
├── backend/             API (NestJS)
│   ├── src/features/    uma pasta por área de negócio (auth, theory, challenge, defense…)
│   ├── src/common/      erros, filtros, tempos do modo demo
│   ├── src/infra/       config, Prisma, fila (pg-boss), cliente do `ai`
│   ├── prisma/          schema, migrations e seeds
│   ├── contracts/       contrato HTTP da API (api.openapi.yaml)
│   └── test/            testes e2e
│
├── ai/                  Serviço de IA (FastAPI)
│   ├── app/             rotas, regras e cliente do Claude
│   ├── contracts/       contrato HTTP do serviço (ai.openapi.yaml)
│   └── evals/           avaliação dos modelos
│
├── content/             enunciados, etapas e rubricas por trilha
├── templates/           repositórios-template do desafio, um por trilha
├── infra/docker/        Dockerfiles do web, da API e do `ai`
├── docs/                PRD, especificação, decisões (STATE.md) e tarefas
├── .github/workflows/   CI de cada app e o deploy
└── docker-compose.yml   sobe o projeto inteiro localmente
```

| Pasta | Para que serve |
| --- | --- |
| `frontend/` | O que o candidato e o admin veem. Só apresentação: toda regra fica no `backend`. |
| `backend/` | Guarda o estado, aplica as regras e roda a fila de jobs. É o **único** que lê e grava no Postgres. |
| `ai/` | Revisa o código e conduz a defesa com o Claude. Sem estado e sem banco: recebe tudo na requisição. |
| `content/` | Enunciados, etapas e rubricas de cada trilha. O banco de questões fica num repositório privado. |
| `templates/` | O repositório que o candidato recebe, com o `grade.yml` e o grader que corrigem o desafio. |
| `infra/` | Dockerfiles de produção dos três apps. |
| `docs/` | Especificação, arquitetura, tarefas e as decisões (`AD-xxx`). |

Cada serviço tem as próprias dependências e lockfile (pnpm no web e na API, uv no `ai`).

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
    A-->>W: tentativa criada (THEORY)
    W-->>C: primeira questão
    loop 15 questões
        C->>A: responde a questão
        A-->>C: próxima questão ou, na última, a nota da teoria
    end

    C->>A: vincula o GitHub (OAuth)
    A->>G: cria o repositório do template com o token do candidato e instala o webhook
    C->>G: push da etapa (3 etapas)
    G->>G: roda o grade.yml no SHA
    G-->>A: webhook de push
    A->>G: lê o run do grade.yml e o artefato skillproof-results no SHA
    G-->>A: resultado dos testes
    A->>Q: analysis.run
    Q->>I: POST /v1/review (código, testes, rubrica)
    I-->>A: nota 0-40, citações, pontos de investigação

    loop 6 perguntas (3 no modo demo)
        A->>I: POST /v1/defense/question
        I-->>A: pergunta
        A-->>C: mostra a pergunta
        C->>A: POST /v1/attempts/current/defense/answer
    end
    A->>I: POST /v1/defense/evaluate
    I-->>A: notas por critério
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

Pré-requisitos: **Node.js 22.13+ ou 24+**, **pnpm 12.16.1**, **Python 3.12+** e **uv**; **Docker** só para o backend de verdade.

```bash
pnpm --dir frontend install --frozen-lockfile
pnpm --dir backend install --frozen-lockfile
(cd ai && uv sync --frozen)
```

### Frontend com o contrato simulado

Não precisa de banco nem de chaves: o [Prism](https://github.com/stoplightio/prism) responde com os exemplos do contrato.

```bash
pnpm mock:api                                          # http://127.0.0.1:4010
API_URL=http://127.0.0.1:4010 pnpm --dir frontend dev  # em outro terminal
```

Abra <http://localhost:3000>. Para escolher o exemplo, mande o header `Prefer: example=<nome>` (por exemplo, `tentativa-pausada`).

### Backend de verdade

```bash
cd backend
cp -n .env.example .env                  # não sobrescreve um .env antigo: confira se DATABASE_URL aponta para localhost:5432
docker compose up -d postgres-dev
pnpm exec prisma migrate deploy          # com o Postgres aceitando conexões na 5432
pnpm content:sync                        # carrega o conteúdo (veja abaixo)
pnpm build && node --env-file=.env dist/main.js
```

```bash
API_URL=http://localhost:3001 pnpm --dir frontend dev   # na raiz, em outro terminal
```

A API sobe em <http://localhost:3001> (`GET /v1/health`) e o Swagger em <http://localhost:3001/v1/docs>, que reflete o [contrato oficial](backend/contracts/api.openapi.yaml) e é só leitura em produção.

Atrás de um proxy (Azure Container Apps), defina `TRUST_PROXY=1` (nº de proxies confiáveis; padrão `0`): sem isso o limite de login e de cadastro, que conta por IP, vale para todos os usuários juntos.

O `content:sync` lê `content/`. A teoria exige um `questions.yaml` com 40+ questões por trilha, que vem do repositório privado (formato em [`content/_example/questions.yaml`](content/_example/questions.yaml)); o `content/demo` não precisa dele.

### Rodar com as imagens do Docker Hub

O `docker-compose.yml` da raiz sobe `ai`, `api` e `web` a partir das imagens publicadas (`caiohseniuk/skillproof-{ai,api,web}`, tag `0.3.1` e `prod`, para `linux/amd64` e `linux/arm64`), na mesma rede.

> **Precisa de um banco de dados local.** O compose não traz Postgres e a imagem da `api` não migra o banco (não leva o Prisma CLI). Antes de subir, tenha na porta `5432` do seu computador um Postgres com as migrations e o conteúdo aplicados. O container da `api` o alcança por `host.docker.internal`.

```bash
# 1. Banco local, migrations e conteúdo (uma vez; precisa do `pnpm --dir backend install`)
cd backend
docker compose up -d postgres-dev                      # skillproof / skillproof, banco skillproof_dev
cp -n .env.example .env                                # a DATABASE_URL já aponta para o localhost:5432
pnpm exec prisma migrate deploy
pnpm content:sync                                      # a teoria exige o questions.yaml das trilhas (veja acima)
cd ..

# 2. Projeto
docker compose up -d                                   # baixa as imagens do Docker Hub
```

Abra <http://localhost:3000> (site) e <http://localhost:3001/v1/health> (API). Para parar: `docker compose down`.

Para **vincular o projeto ao teste local**, o que muda em relação a produção e ao Neon:

| O quê | Onde | Valor local |
|---|---|---|
| Banco | `DATABASE_URL` e `DATABASE_URL_UNPOOLED`, em `docker-compose.yml` | `postgresql://skillproof:skillproof@host.docker.internal:5432/skillproof_dev` (já é o padrão). Para o Neon, troque as duas linhas pelas URLs dele |
| Site chama a API | `API_URL` do `web`, **fixa na imagem**: `http://skillproof-api` | o compose dá ao serviço `api` o apelido `skillproof-api`, então não precisa mudar nada. Outro nome exige reconstruir o `web` (`API_URL` como `--build-arg`) |
| API chama a IA | `AI_SERVICE_URL` | `http://ai:8000` (nome do serviço no compose) |
| Origens e cookie | `FRONTEND_ORIGIN`, `GITHUB_CALLBACK_URL`, `COOKIE_SECURE`, `NODE_ENV` | `http://localhost:3000`, `.../api/v1/github/callback`, `false`, `development` (a imagem vem com `production`, que exige https e chaves novas) |
| Login do GitHub | `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET`, no `.env` da raiz | de um OAuth App seu, com a callback `http://localhost:3000/api/v1/github/callback` |
| IA real | `ANTHROPIC_API_KEY`, no `.env` da raiz | sua chave; sem ela revisão e defesa falham |
| Modo demo | `DEMO_MODE=true` e, se o template do demo estiver em outra conta, `DEMO_TEMPLATE_OWNER` | no `.env` da raiz (veja [Modo demo](#modo-demo)) |

Outra versão: `SKILLPROOF_VERSION=0.3.0 docker compose up -d`. Para construir do código local em vez de baixar: `docker compose up -d --build`. O webhook do GitHub não chega no `localhost`; sem túnel, a plataforma busca o push no GitHub quando a tela consulta o estado (AD-019).

### Serviço de IA

```bash
pnpm --dir ai dev   # http://localhost:8000, GET /healthz
```

Sobe sem chave. Revisão e defesa reais pedem `ANTHROPIC_API_KEY` e os modelos `REVIEW_MODEL`, `INTERVIEW_MODEL` e `EVALUATE_MODEL` (nunca fixos no código).

### Admin e certificado de demonstração

```bash
cd backend
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='uma-senha-forte' pnpm seed   # admin do ambiente
pnpm seed:demo-certificate                                                    # só em ambiente local
```

O segundo comando cria uma pessoa fictícia aprovada e emite o certificado pelo caminho real (a senha é sorteada e aparece uma vez), para ver a verificação e o PDF sem refazer o fluxo.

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
