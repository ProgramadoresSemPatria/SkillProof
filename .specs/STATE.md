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
- **Phase / Task**: Phase 13 do web (`frontend/`): T78 (tela da teoria) concluída na `feat/web-teoria`. Próxima é a T79 (tela do code challenge)
- **Completed**: T1, T4, T9, T70 a T77 (todas na `develop`) e T78: `app/attempt/theory/page.tsx` e `features/theory/` (`theory.tsx`, `question-view.tsx`, `result-view.tsx`) com questão, tempo do servidor, aviso de expirada, painel de questões, resultado e "Refazer a teoria"; `tracks.tsx` agora leva à teoria depois de criar a tentativa. 12 testes novos. Vitest 116 de 116, typecheck e lint limpos. Decisões no `context.md`, "Tela da teoria do web, T78"
- **In-progress** (file:line): none
- **Next step**: depois do merge do PR da T78, seguir com a T79 (tela do code challenge), trocando `NEXT_STAGE_HREF` em `features/theory/result-view.tsx` pela tela do desafio. A revisão já rodou (um ajuste de manutenção, feito); rodar de novo se o PR receber commits de código
- **Blockers**: o `/v1/attempts/current/theory` não traz o estado de cada questão nem etiquetas de tema e nível, então o painel é aproximado (mudança de contrato com o Caio, se quiser o exato). O web não esconde o painel de quem não é admin; só reage ao 403 da API (decidir se uma task própria cobre isso). Certificados e Alertas técnicos no admin dependem de endpoints de listagem no contrato (Caio). `Dashboard` e `Tracks` repetem a carga do `/v1/me`; um hook `useMe` resolveria, fora do escopo. O `/v1/me` não traz as notas por etapa que o design mostra (mudança de contrato com o Caio). O `design/` segue sem a logo correta. T7 e T8 seguem desmarcados até o Caio revisar os contratos
- **Uncommitted files**: none
- **Branch**: `feat/web-teoria` (sai da `develop`)

### Caio

- **Feature**: certification-platform (`.specs/features/certification-platform/`).
- **Branch**: `chore/api-versionamento-72`, com entrega parcial da #72.
- **Concluído nesta branch**: T11, com comparação dos schemas das operações implementadas, Swagger OpenAPI 3.1 e rejeição de filtros globais desconhecidos; merge local da #78 em `846f1bf`. O caminho do webhook da T38 e os metadados Swagger já haviam sido alinhados.
- **Pendente**: as exceções das rotas da T38 e T54 dependem de suas implementações; T21 também segue pendente. O PR #85 não contém o commit local `a49f2ef` nem a correção de filtro global feita nesta branch.
- **Próximo passo**: revisar a coordenação entre os PRs #80 e #85 antes de publicar ou integrar qualquer alteração. Não fazer push, merge remoto nem fechar a #72 sem autorização.
- **Validação**: 105 testes unitários, 74 e2e em PostgreSQL isolado, lint e typecheck do backend passaram; o gate prévio da spec passou com 17 avisos.
- **Referência anterior**: T24/T25 foram integradas no PR #49 e a comparação de `feat/auth-conta` foi concluída na #44.

### Matheus

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: CI do `ai/` (a parte da T6 que é de quem toca o `ai/`) na branch `chore/ci-ai`. T10 mergeada pelo PR #35. T48 em stand-by a pedido do Matheus
- **Completed**: T3, T10, T12, T44, T45, T46 e T47. `.github/workflows/ci-ai.yml`: `uv sync --locked`, ruff (lint e formatação), mypy e pytest, em PR que toque `ai/` e em push na `main`. A T6 segue desmarcada: falta o `ci-api.yml` (Caio)
- **In-progress** (file:line): none
- **Next step**: T61 (template AI Engineer), que precisa do Docker instalado (não está nesta máquina) e depende formalmente da T6: confirmar se segue sem o `ci-api.yml`. T48, quando sair do stand-by: `cd ai && uv run python -m evals.run_eval --model claude-haiku-5-5 --model claude-sonnet-5-5` (precisa de `ANTHROPIC_API_KEY` e autorização; não gravar a chave no repositório), registrar a decisão no `context.md` e marcar o T48
- **Blockers**: Docker ausente (T61). `EVALUATE_MODEL` e `INTERVIEW_MODEL` não têm default (as rotas respondem 500 sem elas). Divergência de contrato do 413 (só `/v1/review` o lista) segue com o Caio. Correção do handoff anterior: o gate `pnpm build; pnpm typecheck; pnpm lint` da raiz **não** está quebrado; falhou só porque o `frontend` estava sem `pnpm install` nesta máquina
- **Uncommitted files**: none
- **Branch**: chore/ci-ai
