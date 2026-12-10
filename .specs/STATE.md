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
- **Phase / Task**: Phase 13 do web (`frontend/`): T1, T4, T9, T70 a T78 estão na `develop` (a T78, tela da teoria, entrou no PR #56). Corrijo achados da auditoria #73 no frontend; a próxima task de feature é a T79 (tela do code challenge)
- **Completed**: #75 (destino pós-autenticação, PR #82) e #74 (mapa de questões expiradas, PR #84) estão na `develop`. #76 (renovação de sessão entre abas) está pronta na branch `fix/web-renovacao-entre-abas-76`: `createSessionApi` em `frontend/src/lib/api/browser.ts` roda o `POST /v1/auth/refresh` dentro de `navigator.locks` (Web Locks, cadeado `skillproof-session-refresh`), então as renovações de abas diferentes entram em fila e quem espera usa o cookie que a outra rotacionou; a rotação do backend não muda. A promessa por aba continua. Sem Web Locks, ou se o cadeado falhar, renova sem ele. O refresh tem timeout de `REFRESH_TIMEOUT_MS` (10 s, `AbortController`): estourado, conta como falha e libera o cadeado para as outras abas. Seis testes novos em `browser.test.ts` (duas abas com cadeado em memória, falha de renovação, defeito reproduzido sem cadeado, uma renovação por aba, cadeado quebrado, refresh que trava). Vitest 135 de 135, typecheck e lint limpos. Revisão (`open-code-review-delegate`, `--from origin/develop`): 1 arquivo revisado (`browser.ts`), 1 pulado (o teste, exclusão padrão da ferramenta); o único achado (baixo: renovação sob o cadeado sem timeout) foi corrigido com o timeout acima
- **In-progress** (file:line): none
- **Next step**: abrir o PR da #76 para a `develop` e, depois do merge, seguir com #57 (confirmar com o Caio a quem pertence: o corpo diz que falta o controller no backend). Depois, a T79, trocando `NEXT_STAGE_HREF` em `features/theory/result-view.tsx` pela tela do desafio
- **Blockers**: o `/v1/attempts/current/theory` não traz o estado de cada questão nem etiquetas de tema e nível, então o painel é aproximado; um `expiredIndexes` no contrato resolveria o mapa (mudança com o Caio). O resumo do painel ainda diz "respondidas" a partir do `answeredCount`, que inclui expiradas. O web não esconde o painel de quem não é admin; só reage ao 403 da API. Certificados e Alertas técnicos no admin dependem de endpoints de listagem no contrato (Caio). `Dashboard` e `Tracks` repetem a carga do `/v1/me`; um hook `useMe` resolveria, fora do escopo. O `/v1/me` não traz as notas por etapa que o design mostra (contrato com o Caio). O `design/` segue sem a logo correta. T7 e T8 seguem desmarcados até o Caio revisar os contratos
- **Uncommitted files**: none
- **Branch**: `fix/web-renovacao-entre-abas-76` (sai da `develop`)

### Caio

- **Na `develop`**: schema e migration (#41), banco e CI (#43), cadastro e sessão inicial na mesma transação (T23, #46).
- **Branch `feat/api-sessao-guards`**: T24 cobre login, bloqueio, rotação de refresh e logout; T25 adiciona os guards e protege `GET /v1/me`.
- **Após o merge**: comparar o `backend/` com `feat/auth-conta` antes de remover a referência (#44).
- **Próximo trabalho**: T11 (teste de contrato do Nest) e T21 (precedência do status do certificado) seguem pendentes. T26–T31 não fazem parte desta entrega; os dados de tentativa, certificado e GitHub em `/me` dependem das próximas etapas.

### Matheus

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: CI do `ai/` (a parte da T6 que é de quem toca o `ai/`) na branch `chore/ci-ai`. T10 mergeada pelo PR #35. T48 em stand-by a pedido do Matheus
- **Completed**: T3, T10, T12, T44, T45, T46 e T47. `.github/workflows/ci-ai.yml`: `uv sync --locked`, ruff (lint e formatação), mypy e pytest, em PR que toque `ai/` e em push na `main`. A T6 segue desmarcada: falta o `ci-api.yml` (Caio)
- **In-progress** (file:line): none
- **Next step**: T61 (template AI Engineer), que precisa do Docker instalado (não está nesta máquina) e depende formalmente da T6: confirmar se segue sem o `ci-api.yml`. T48, quando sair do stand-by: `cd ai && uv run python -m evals.run_eval --model claude-haiku-5-5 --model claude-sonnet-5-5` (precisa de `ANTHROPIC_API_KEY` e autorização; não gravar a chave no repositório), registrar a decisão no `context.md` e marcar o T48
- **Blockers**: Docker ausente (T61). `EVALUATE_MODEL` e `INTERVIEW_MODEL` não têm default (as rotas respondem 500 sem elas). Divergência de contrato do 413 (só `/v1/review` o lista) segue com o Caio. Correção do handoff anterior: o gate `pnpm build; pnpm typecheck; pnpm lint` da raiz **não** está quebrado; falhou só porque o `frontend` estava sem `pnpm install` nesta máquina
- **Uncommitted files**: none
- **Branch**: chore/ci-ai
