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
- **Phase / Task**: Phase 8 do back, T49 a T53 (análise, defesa, prazos, avaliação e resultado), na branch `feat/api-analise-defesa-certificado-126`, a partir da `develop` (aa080ca). Vandilson assumiu T49 a T56 da #126; as T36 a T43 (desafio de código, #125) ficam com o Caio. O web (`frontend/`) segue concluído na `develop`
- **Completed**: T49 (`0db7651`), T50 (`51a9a50`), T51 (`19e8f05`), T52 (`d37fdf0`), T53 (`c7fcc83`). Validação: 274 e2e, `tsc` e `eslint` limpos (conferidos em 2026-12-11; unit 159 segundo o worker). Revisão `open-code-review-delegate` contra `origin/develop`, por um revisor independente: 41 de 41 arquivos revisados, 0 pulados, 0 críticos, 0 altos, 6 médios e 2 baixos (o 2 foi corrigido) (abaixo). Decisões: a T49 lê o código por uma porta `ChallengeCodeSource` (`backend/src/review/challenge-code-source.ts`, `listFiles` e `readFile` por owner, nome e SHA), hoje com um provider que sempre falha; a T36 do Caio troca o `useClass` pelo da Octokit. `CodeReview.criteria` guarda `{summary, items}` e `DefenseSession.evaluation` guarda os rótulos pt/en, sem migration. `StepSubmission.testResults` deve ser `[{name, passed}]` por etapa (T38 a T40). O `analysis.run` recebe `locale` no job; a T43 deve passá-lo em `AnalysisService.enqueue(attemptId, locale)`. Pontos 20 e 21 do handoff anterior: a 2ª janela da defesa abre como `AWAITING_START` e vira `RETRY_AVAILABLE` se a 1ª teve nota; `GET /analysis` mostra o último desafio fechado e antes disso responde 409 `STAGE_NOT_AVAILABLE`. Precedência do status do certificado (T21), aprovada: INVALID_SIGNATURE > REVOKED > EXPIRED > VALID
- **In-progress** (file:line): none
- **Next step**: abrir o PR 1 (T49 a T53) para a `develop`, com o Evidence da revisão. Depois, PR 2 em branch encadeada: T54, T55, T56 e o "aparece na verificação" da T59. A T21 pode já estar com o Caio: confirmar com ele antes de fazer. Em aberto na revisão do PR 1 (nenhum bloqueia): (1) `jobs.send` depois do commit só é logado, sem reconciliação: um envio perdido deixa a defesa sem pergunta, sem avaliação ou sem `results.finalize`; (2) resolvido em `d11ba44`: a chamada ao `ai` tem prazo de 120 s e cai no retry e na pausa; (3) o `resume` do admin não libera o teto de custo e a primeira chamada pausa de novo; (4) corrida de job duplicado gasta custo da IA à toa; (5) `JOBS_RETRY_DELAYS_SECONDS` vazio vira `[0]`; (6) decisão do Vandilson: manter o `pt` por padrão no `resume` por ora; o certo é uma coluna `locale` em `Attempt`, junto com a T43 (o `resume` reenfileira a análise sem `locale`, então quem usa en recebe a revisão em pt); (7) `defense.service.ts` usa `60` e `20_000` fixos em vez de `PASS_MARK` e do limite do contrato; (8) `GET /result` mostra a avaliação da defesa anterior durante a 2ª janela. Custos estimados por chamada (revisão 0,010, pergunta 0,002, avaliação 0,005 USD) valem para Haiku; com Sonnet na revisão (cerca de 0,12) é preciso ajustar. Só existe `content/ai-engineer`; as outras trilhas pausam a tentativa, e `content/` precisa ir na imagem de deploy. A #101 ficou resolvida em parte: o 502 do `ai` não informa consumo (depende da #66)
- **Blockers**: back: o e2e `THEO-05` do #119 falha quando a fila `pg-boss` do banco de e2e acumula jobs (issue #123); apagar o schema `pgboss` do banco descartável antes da suíte resolve. Web, divergências design × contrato para o Caio decidir: divergências design × contrato para o Caio decidir (contrato primeiro, AD-008): (1) `GET /analysis` não traz "Resultado dos testes: 3 de 3 etapas" nem as "3 tentativas" da revisão da IA que as capturas 13-13 e 13-04 mostram; a tela omite os dois. (2) O termo do desafio (13-08) mostra repositório e escopos, mas `GET /challenge` em `NOT_STARTED` traz `repo: null` e `variant: null`. (3) `/v1/attempts/current/theory` não traz o estado por questão nem etiquetas de tema e nível; um `expiredIndexes` no contrato resolveria o mapa, e o resumo do painel diz "respondidas" a partir do `answeredCount`, que inclui expiradas. (4) O web não esconde o painel de quem não é admin; só reage ao 403. (5) Certificados e Alertas técnicos no admin ficam fora por decisão de produto (2026-12-10): nenhum ADM-* os pede, o design não tem as telas e o contrato não tem as listagens; precisam de spec, design e contrato antes de código. (6) resolvido no hook `useMe`; (7) O `/v1/me` não traz as notas por etapa. (8) `design/` segue sem a logo correta. (9) T7 e T8 seguem desmarcados até o Caio revisar os contratos. (10) resolvido no PR #111; (11) o `GET /defense` não traz notas por etapa, commit nem testes, então a tela omite os cards "Até aqui" e "Contexto usado pela IA" e o selo "Code challenge aprovado com 78" (13-14, 07); (12) o estado da defesa não traz o nome do candidato (avatar "AR") nem a trilha (breadcrumb); (13) o `GET /result` não traz "Testes das 3 etapas 60/60" (captura 08): a tela mostra só a revisão da IA (18/40). O `pdfUrl` só vem em `/v1/certificates/mine`, então "Baixar PDF" fica para a T83; (14) resolvido no PR #111; (15) a 08 mostra avatar e o menu "Avaliação atual" com as notas, que dependem do `AppShell` e do `/v1/me`; (16) `MyCertificate` não traz QR code nem os dados do painel "Assinatura digital" (estado 17): a tela do certificado omite os dois e mostra o `status`; (17) `VerificationEvidence.challenge` não traz o máximo da parte de testes ("60 de 60"), e `defense.turns` não traz o total de perguntas ("Mostrando 2 de 6"); (18) `signature.publicKeyUrl` vem relativo, e o web o monta como `/api` + caminho: o contrato deveria dizer a origem ou mandar URL absoluta; (19) sem regra na spec: um certificado revogado ou expirado continua com "Baixar PDF" na tela do certificado; refação para o Caio (contrato primeiro): (20) na 2ª janela, a defesa fica em `RETRY_AVAILABLE` até o clique ou volta para `AWAITING_START` com `tryNumber: 1`? O web aceita os dois; (21) o que `GET /analysis` responde depois que o desafio volta para `CHALLENGE`? (22) faltam exemplos nomeados de defesa em `RETRY_AVAILABLE`/`FAILED`, desafio em `FAILED` e análise reprovada; (23) a ATT-08 da spec não lista as voltas de refação que `attempt-state.ts` já implementa; (24) a nota mínima 60 está fixa em `theory/result-view.tsx` e nos dois `retry-view.tsx`: passar a ler `scoring.stageMinimum` do `GET /v1/config` quando a #57 existir; achados do teste no navegador, para o Caio (contrato primeiro): (25) para a mesma tentativa, a lista do admin mostra "3 sinais" (`signalCount`) e o detalhe "6 sinais" (`signals.items.length`): o contrato não diz o que o `signalCount` conta; (26) `POST /defense/start` não tem exemplo, e o Prism inventa um estado (0 perguntas, datas de 2019) que a tela mostra; (27) o exemplo `defesa` dá 3:12 para responder, mas o `modo-demo` de `GET /v1/config` diz 60 s por resposta
- **Uncommitted files**: none
- **Branch**: `feat/api-analise-defesa-certificado-126` (sai da `develop`)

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
- **Phase / Task**: T65 fechada (critério do `pnpm content:sync`), PR para a `develop` aberto. T48 em stand-by a pedido do Matheus (PR #19)
- **Completed**: T3, T10, T12, T44 a T47, T61 a T64 (PR #134), T65 (PRs #136 e este), T66 (PR #137), T68 (PR #139) e o CI do `ai/` (PR #36). Na T65: o `content:sync` da T31 recusava as 46 questões porque o formato divergia (`correct` e `pt`/`en` direto na alternativa, contra `answer` e `text: {pt, en}` do sync). O conteúdo foi convertido para o formato do sync, sem mexer no `sync.ts` (decisão do Matheus): o `content/_example/questions.yaml` aqui e o `ai-engineer/questions.yaml` no repositório privado (commit `0047741`, já enviado). No Postgres de e2e: `AI_ENGINEER: 46 questões, 46 versões novas` e, na segunda rodada, `0 versões novas`. Revisão `open-code-review-delegate`: 1 de 1 arquivo revisado, 0 achados
- **In-progress** (file:line): none
- **Next step**: T67 e T69 (conteúdo Full Stack e Data Engineer). O `questions.yaml` de cada trilha usa o formato do sync (`answer`, `text: {pt, en}`) e vai para o repositório privado, em `full-stack/` e `data-engineer/`. Antes do PR, rodar `pnpm content:sync` com o banco copiado para `content/<trilha>/`. O `challenge.yaml` da Data Engineer usa os marcadores `{{delimiter}}`, `{{decimalSeparator}}` e `{{dateFormat}}`, e os status válidos ficam só no `skillproof.config.json`
- **Blockers**: Para o Caio: o `deploy.yml` (T87) precisa clonar `ProgramadoresSemPatria/repo-privado-matheus` com uma credencial só de leitura (deploy key como secret) e copiar os bancos antes do sync; as instruções da AI Engineer usam `{{maxOutputTokens}}`; no CHAL-10, a união dos `allowedFiles` das etapas 1 a N vale para as duas trilhas. `ANTHROPIC_API_KEY` ausente (T48). `EVALUATE_MODEL` e `INTERVIEW_MODEL` sem default. A divergência do 413 segue com o Caio. A marcação da T8 está num `git stash` na outra máquina (`C:\Users\mathe\...`), não nesta
- **Uncommitted files**: none
- **Branch**: feat/content-sync-ai-engineer
