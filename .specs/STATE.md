# STATE

## Decisions

### AD-001
- **Decision**: Monorepo com três apps: Next.js (web), NestJS (API e orquestração) e um serviço de IA em Python, que conversa com o NestJS via HTTP.
- **Reason**: A equipe domina Node.js, e o ecossistema de IA é mais maduro em Python. Separar as três apps permite que os 3 devs trabalhem em paralelo.
- **Trade-off**: São duas runtimes para operar, e o contrato HTTP entre NestJS e Python precisa ser versionado.
- **Scope**: Todo o projeto.
- **Date**: 2026-12-07
- **Status**: active

### AD-002
- **Decision**: O repositório do code challenge é criado na conta GitHub do próprio candidato, a partir de um template por role, via Octokit.
- **Reason**: Decisão do usuário. O repositório fica no portfólio do candidato e poderá ser público como evidência do certificado.
- **Trade-off**: O candidato controla o repositório: workflows, histórico e webhook. A autoridade da nota precisa ficar fora dele (ver rodada 2).
- **Scope**: Code challenge, correção e certificado.
- **Date**: 2026-12-07
- **Status**: active

### AD-003
- **Decision**: A nota do code challenge vem só da API do GitHub, via Octokit: o run de `.github/workflows/grade.yml` do SHA avaliado e o artefato que ele gera. Ela nunca vem de um valor enviado pelo repositório ou pelo candidato. Um diff (via compare) que toque arquivos fora da lista permitida da etapa recusa o envio.
- **Reason**: O pipeline roda no repo do candidato (AD-002), e o candidato controla esse repo. Ler o resultado no GitHub e limitar os arquivos alteráveis impede que o candidato forje a nota.
- **Trade-off**: Os testes ficam públicos (repo público) e precisam ser parametrizados por seed. A plataforma depende da disponibilidade da API do GitHub.
- **Scope**: Code challenge, grader e evidências da verificação.
- **Date**: 2026-12-07
- **Status**: active

### AD-004
- **Decision**: A aplicação roda em Azure Container Apps (web, api e ai, um único ambiente `demo` com `DEMO_MODE=true`), com Azure Container Registry e Azure Key Vault, e o banco é PostgreSQL no Neon, plano Free, na região padrão.
- **Reason**: A equipe tem créditos na Azure e quer o banco no Neon gratuito. É um projeto de hackathon, então a região não importa e um ambiente de demo basta.
- **Trade-off**: O Neon não aceita mais projetos novos na Azure, então o banco fica na AWS, com latência entre nuvens. A cota do Free (100 CU-horas/mês por projeto, somando todas as branches) pode suspender o banco se acabar. Produção com tempos reais fica para depois.
- **Scope**: Todo o projeto: deploy, conexões com o banco e ambientes de dev (uma branch do Neon por dev).
- **Date**: 2026-12-08
- **Status**: active

### AD-005
- **Decision**: O NestJS é o único serviço que lê e grava no Postgres e roda a fila (pg-boss). O serviço Python não tem estado nem banco. Os clientes entre os serviços são gerados a partir do OpenAPI de quem é chamado.
- **Reason**: O estado fica num lugar só, o serviço Python é testável com entradas fixas, e uma mudança de contrato quebra o build de quem chama. Isso resolve o versionamento do contrato HTTP deixado em aberto no AD-001.
- **Trade-off**: Toda chamada ao Claude passa por um salto HTTP a mais, e o NestJS carrega toda a orquestração, os retries e os prazos.
- **Scope**: `apps/api`, `apps/ai`, `apps/web` e os pacotes `packages/api-client` e `packages/ai-client`.
- **Date**: 2026-12-08
- **Status**: superseded by AD-006

### AD-006
- **Decision**: O NestJS é o único serviço que lê e grava no Postgres e roda a fila (pg-boss); o serviço Python não tem estado nem banco. Os contratos vêm primeiro: `docs/contracts/api.openapi.yaml` (web ↔ api) e `docs/contracts/ai.openapi.yaml` (api ↔ ai) são escritos à mão no início, são a fonte da verdade, geram os clientes TypeScript e o mock do front, e o CI quebra quando o OpenAPI gerado pelo código diverge deles.
- **Reason**: Com um dev por app, o front e o serviço de IA começam no dia 1 sem esperar o back. O estado continua num lugar só, e o contrato versionado resolve o trade-off do AD-001.
- **Trade-off**: Meio dia no início para escrever e revisar os contratos, e toda mudança de contrato passa primeiro pelo YAML. Toda chamada ao Claude passa por um salto HTTP a mais.
- **Scope**: `apps/api`, `apps/ai`, `apps/web`, `docs/contracts/`, `packages/api-client`, `packages/ai-client`.
- **Date**: 2026-12-08
- **Status**: active

## Handoff

### Vandilson

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: Phase 1: T1 (monorepo, PR #12, feito no lugar do Caio) e T4 (scaffold do `apps/web`, PR da `feat/web-scaffold`) concluídos
- **Completed**: T1: raiz com Turborepo, `pnpm-workspace.yaml` e `packages/config` (TypeScript `~6.0.3` e ESLint 9: o typescript-eslint e o eslint-config-next não aceitam o TypeScript 7 nem o ESLint 10). T4: `apps/web` com Next.js 16 (App Router), next-intl sem prefixo na URL (`resolveLocale` em `apps/web/src/i18n/locale.ts`: idioma de maior `q` que começa com `pt` → pt, senão en), tema Tailwind com os tokens do `design/` em `apps/web/src/app/globals.css`, fontes Fraunces, Public Sans e JetBrains Mono, página inicial mínima e Vitest com Testing Library (9 testes I18N-01 e I18N-02). Gate da raiz verde. Decisões no `context.md`, "Início do web"
- **In-progress** (file:line): none
- **Next step**: T9 (`packages/api-client` gerado do `api.openapi.yaml` e `pnpm mock:api` com Prism); depois T70 em diante. A logo correta entra depois, pelo Vandilson (hoje "Skillproof" é texto em `apps/web/src/app/page.tsx`)
- **Blockers**: none. Em aberto para o time: nenhuma tarefa monta a landing completa (`/`, `design/exports/01-landing.png`); o T70 só cobre layout e selo do modo demo. T7 e T8 seguem desmarcados até o Caio revisar os contratos
- **Uncommitted files**: none
- **Branch**: `feat/web-scaffold` (sai da `chore/monorepo-pnpm-turborepo`; entra depois do PR #12)

### Caio

Sem handoff ainda.

### Matheus

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: Phase 7 do `apps/ai`: T45 concluído na branch `feat/ai-review` (PR para a `develop`); T3, T12 e T44 já estão na `develop` (PRs #11 e #13)
- **Completed**: T3, T12, T44 e T45. O T45 é o `POST /v1/review` em `apps/ai/app/review.py`: rubrica base + critério da trilha, nota por critério limitada a 10 e total somado no código, citações e pontos de investigação validados contra os arquivos enviados, código como dado delimitado (sufixo do delimitador derivado do hash do código) e corte em 60 mil tokens com `count_tokens`. Erros em `application/problem+json` (`app/errors.py`): 413, 422, 500 e 502 com `code`. O `LLMUpstreamError` leva `code` e `details`; `LLMClient`, `FakeLLM` e `ClaudeLLM` ganharam `count_tokens`. Gate: `cd apps/ai && uv run pytest`, 59 testes passando, com `ruff` e `mypy` strict limpos; o teste de contrato do T12 passa com `/v1/review`
- **In-progress** (file:line): none
- **Next step**: T46 (`POST /v1/defense/question` em `apps/ai/app/defense_question.py`): reaproveitar `app/schemas.py`, `app/errors.py` (`ERROR_RESPONSES`) e `app/dependencies.py`; a defesa recebe só os arquivos usados na revisão e não conta tokens de novo. Depois T47 (rubrica da defesa no `apps/ai`, sem `rubric` no pedido) e T48. O T10 (`packages/ai-client`) entra quando o `docs/contracts` estiver revisado pelo Caio
- **Blockers**: `REVIEW_MODEL` não tem default (o endpoint responde 500 sem ela): quem fizer o deploy precisa defini-la, e `INTERVIEW_MODEL` e `EVALUATE_MODEL` seguem a mesma regra nos T46 e T47. A tabela `PRICES` cobre só `claude-haiku-5-5` e `claude-sonnet-5-5` e assume cache de 5 minutos. O limite de 2 MB olha só o `Content-Length`. Lacuna de spec: com nenhum arquivo cabendo nos 60 mil tokens, a revisão devolve 413 `PAYLOAD_TOO_LARGE` (decisão minha, sem critério na spec). Falta o Caio revisar o contrato api ↔ ai para marcar o T8
- **Uncommitted files**: none
- **Branch**: feat/ai-review
