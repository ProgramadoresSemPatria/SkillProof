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
- **Phase / Task**: Phase 1: T1 (monorepo) feito pelo Vandilson no lugar do Caio, no PR da `chore/monorepo-pnpm-turborepo`; T4 (scaffold do `apps/web`) em andamento na `feat/web-scaffold`
- **Completed**: T1: `package.json` da raiz com `build`, `typecheck`, `lint` e `test` via Turborepo; `pnpm-workspace.yaml` (`apps/*`, `packages/*`); `turbo.json`; `packages/config` (tsconfig base estrito, ESLint com typescript-eslint, Prettier). TypeScript fixado em `~6.0.3`: o typescript-eslint ainda não aceita o 7. Gate `pnpm build && pnpm typecheck && pnpm lint && pnpm test` verde na raiz, com os 12 testes do `apps/ai`. Decisões no `context.md`, "Início do web": T1 com o Vandilson, Tailwind CSS no web, pastas como no plano. T7 e T8 continuam desmarcados até o Caio revisar os contratos
- **In-progress** (file:line): T4 na `feat/web-scaffold`: testes escritos (`apps/web/src/i18n/locale.test.ts`, `apps/web/src/app/page.test.tsx`), app ainda não
- **Next step**: terminar o T4; depois T9 (`packages/api-client` e `pnpm mock:api`). Com o T1 na `develop`, o T2 do Caio e o T10 do Matheus ficam liberados
- **Blockers**: none. O build da raiz exige o `uv` instalado, porque o build do `apps/ai` roda `uv sync` (`brew install uv`)
- **Uncommitted files**: none nesta branch
- **Branch**: `chore/monorepo-pnpm-turborepo` (T1); `feat/web-scaffold` (T4, sai desta)

### Caio

Sem handoff ainda.

### Matheus

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: Phase 7 do `apps/ai`: T44 concluído na branch `feat/ai-claude-client` (PR para a `develop`); T3 e T12 já estão na `develop` (PR #11)
- **Completed**: T3, T12 e T44. O T44 é o `ClaudeLLM` em `apps/ai/app/llm/claude.py`: `output_config.format` com o schema do Pydantic via `transform_schema`, `cache_control` no bloco `context` (fecha o prefixo `system` + `context`), custo em micro-US$ a partir do `usage` e `LLMUpstreamError` (`status_code = 502`) para `stop_reason` diferente de `end_turn`, resposta fora do schema e modelo sem preço. Gate: `cd apps/ai && uv run pytest`, 22 testes passando, com `ruff` e `mypy` strict limpos
- **In-progress** (file:line): none
- **Next step**: T45 (`POST /v1/review` em `apps/ai/app/review.py`): trocar o 422 padrão do FastAPI pelo `application/problem+json` do contrato (o T12 falha até isso) e mapear `LLMUpstreamError` para 502 tipado. Depois T46 e T47. O T10 (`packages/ai-client`) entra quando o T1 estiver na `develop`
- **Blockers**: o `**Build**:` da raiz só fica verde com o T1 do Caio; até lá o `apps/ai` usa só o gate do uv. A tabela `PRICES` cobre só `claude-haiku-5-5` e `claude-sonnet-5-5` (fonte: página de pricing da Anthropic, conferida em 2026-12-09) e assume cache de 5 minutos. Falta o Caio revisar o contrato api ↔ ai para marcar o T8
- **Uncommitted files**: none
- **Branch**: feat/ai-claude-client
