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
- **Status**: superseded by AD-008

### AD-007
- **Decision**: Cada serviço mantém suas próprias dependências, configurações e lockfile. Os clientes HTTP gerados ficam no serviço que os consome; não há `packages/` compartilhado.
- **Reason**: O time quer isolar os serviços para executá-los em containers separados.
- **Trade-off**: Algumas configurações de desenvolvimento são duplicadas e cada serviço precisa instalar suas próprias dependências.
- **Scope**: `apps/web`, `apps/api`, `apps/ai` e as referências aos caminhos de clientes da AD-006. Os contratos OpenAPI e a geração de clientes da AD-006 continuam obrigatórios.
- **Date**: 2026-12-09
- **Status**: active

### AD-008
- **Decision**: Os serviços ficam em `frontend/`, `backend/` e `ai/`. O NestJS continua sendo o único serviço que acessa o Postgres e executa a fila; o Python permanece sem estado e sem banco. Os contratos HTTP são escritos primeiro e mantidos pelo serviço que responde: `backend/contracts/api.openapi.yaml` e `ai/contracts/ai.openapi.yaml`. Eles continuam sendo a fonte da verdade para gerar os clientes TypeScript e o mock do front, e o CI deve detectar divergências em relação ao OpenAPI gerado pelo código.
- **Reason**: O time quer identificar e organizar cada serviço diretamente na raiz, mantendo dependências e lockfiles separados conforme AD-007.
- **Trade-off**: Gerar clientes e builds que os utilizem requer acesso ao contrato do serviço chamado; os contextos de futuros containers precisam incluí-lo.
- **Scope**: `frontend/`, `backend/`, `ai/` e as referências aos contratos das AD-006 e AD-007.
- **Date**: 2026-12-09
- **Status**: active

## Handoff

### Vandilson

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: Phases 1 e 2 do web concluídas: T1 (monorepo, PR #12, feito no lugar do Caio), T4 (`apps/web`, PR #14) e T9 (`packages/api-client` e `pnpm mock:api`, branch `feat/api-client`). Parado antes do T70: as telas do `design/` estão desatualizadas
- **Completed**: T1: raiz com Turborepo e `packages/config` (TypeScript `~6.0.3` e ESLint 9). T4: Next.js 16, next-intl pelo `Accept-Language`, tema Tailwind com os tokens do `design/`, 9 testes I18N-01/02. T9: `@skillproof/api-client` gera os tipos do `api.openapi.yaml` no `pnpm build` (openapi-typescript) e expõe `createApiClient` (openapi-fetch, `credentials: 'include'`); `pnpm mock:api` sobe o Prism em `localhost:4010` e responde aos exemplos de `Prefer: example=`. Decisões no `context.md`, "Início do web"
- **In-progress** (file:line): none
- **Next step**: atualizar as telas do `design/` antes do T70 (layout e selo do modo demo). A logo correta entra depois, pelo Vandilson (hoje "Skillproof" é texto em `apps/web/src/app/page.tsx`). O T10 do Matheus segue a mesma escolha do T9 (openapi-typescript + openapi-fetch)
- **Blockers**: telas desatualizadas bloqueiam o T70 em diante. Em aberto para o time: nenhuma tarefa monta a landing completa (`/`, `design/exports/01-landing.png`). T7 e T8 seguem desmarcados até o Caio revisar os contratos
- **Uncommitted files**: none
- **Branch**: `feat/api-client` (sai da `feat/web-scaffold`, que sai da `chore/monorepo-pnpm-turborepo`; merge na ordem #12, #14, este)

### Caio

Sem handoff ainda.

### Matheus

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: Phase 7 do `apps/ai`: T48 parcial na branch `feat/ai-eval` (sai da `develop`; T47 entrou pelo PR #18)
- **Completed**: T3, T12, T44, T45, T46 e T47. T48 só em parte: `apps/ai/evals/samples.py` (10 soluções AI Engineer, da melhor para a pior, com uma injeção na S09) e `apps/ai/evals/run_eval.py` (passa cada uma por `review_code`, imprime ordem esperada e obtida, Spearman, inversões e custo; `--model` repetido compara modelos; sai com 1 se a ordem não se mantiver). Exercitado só com o `FakeLLM`: ordem certa dá "mantida", invertida dá "NÃO mantida". O T48 segue desmarcado no `tasks.md`
- **In-progress** (file:line): none
- **Next step**: rodar o eval com a API real e fechar o T48: `cd apps/ai && uv run python -m evals.run_eval --model claude-haiku-5-5 --model claude-sonnet-5-5` (precisa de `ANTHROPIC_API_KEY`, que não estava definida na máquina do escritório; não gravar a chave em arquivo do repositório). Depois registrar a decisão Haiku/Sonnet no `context.md`, marcar o T48 no `tasks.md` e tirar o PR de rascunho. Depois o T10 (`packages/ai-client`), quando o Caio revisar o `docs/contracts`
- **Blockers**: `ANTHROPIC_API_KEY` não definida onde rodei (o eval não foi executado). `EVALUATE_MODEL` e `INTERVIEW_MODEL` não têm default (as rotas respondem 500 sem elas): quem fizer o deploy precisa defini-las. Divergência de contrato do 413 (só `/v1/review` o lista) segue com o Caio. `mypy` reclama de `types-PyYAML` em `tests/contract.py` (anterior)
- **Uncommitted files**: none
- **Branch**: feat/ai-eval
