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
- **Phase / Task**: Phase 9 do back (painel admin, P2): T57 a T60 na branch `feat/api-admin-t57-t60`, empilhada sobre `feat/api-teoria-t32-t33` (PR #119 do Caio, em draft). O web (`frontend/`), Phase 13, está concluído e na `develop`: T1, T4, T9, T70 a T84 e T90, mais a página inicial sem scroll (#132) e o botão Sair (#133)
- **Completed**: T57 (`GET /v1/admin/attempts`, filtros por trilha, grupo de status e sinais, paginada), T58 (`GET /v1/admin/attempts/:id`), T60 (`POST /v1/admin/users/:id/reset-cooldown` e `POST /v1/admin/attempts/:id/resume`, com prazos da defesa recriados, `deadlineVersion` incrementada e alertas abertos resolvidos). T59 (`POST /v1/admin/certificates/:code/revoke`) está **parcial**: o critério "revogado aparece na verificação" depende da T56, que não existe; o 400, o 404, o 409 `ALREADY_REVOKED` e a gravação estão provados. Commits: `8bb74ea` (T57), `58f8a8f` (T58), `cd1e281` (T59), `3668713` e `d56b235` (T60), `45940ba` (correção do `tasks.md`) e `6a1b31c` (achado da revisão). Validação: 143 testes unitários e 171 e2e, typecheck e lint limpos. Revisão `open-code-review-delegate` do intervalo contra `origin/feat/api-teoria-t32-t33`: 17 de 17 arquivos revisáveis revisados, 0 pulados; 1 achado corrigido (`?status=toString` respondia 500, agora 400 `VALIDATION_FAILED`). O status do certificado no detalhe é `REVOKED > EXPIRED > VALID`, derivado só ali: a T21 (`certificateStatus`, com `INVALID_SIGNATURE`) segue aberta e a precedência dela não foi decidida
- **In-progress** (file:line): none
- **Next step**: com o OK explícito, fazer o push e abrir o PR da `feat/api-admin-t57-t60`. A base é `feat/api-teoria-t32-t33` enquanto o #119 não entrar na `develop`; depois do merge dele, repontar para a `develop` (sem push direto na `main`). Repetir a revisão se entrarem commits novos. Pendências a anotar no Evidence: T59 parcial; o `resume` ainda não reenfileira o job que falhou em `ANALYZING` e `EVALUATING` (T49, T52) nem os jobs de prazo da defesa (T51); `hasSignals` filtra pela coluna `hasIntegritySignals` e `signalCount` conta linhas de `IntegritySignal`, então a T34 precisa mantê-las em sincronia; revogar não libera `User.certifiedTrack` (CERT-05) e a spec não diz se deveria; o código do certificado é sensível a caixa no `revoke`; o papel de admin vem só do JWT (até 15 minutos de atraso). No web, a próxima tarefa é a landing completa da captura 01-landing (como funciona, trilhas, exemplo de certificado, topo com navegação) e o atalho para o dashboard do usuário logado. A Phase 14 (T85 em diante) é do Caio, e a #57 da auditoria #73 (`GET /v1/config`) também
- **Blockers**: back: a branch depende dos PRs #116 a #119 do Caio (empilhados), então não entra antes deles. O e2e `THEO-05` do #119 falha quando a fila `pg-boss` do banco de e2e acumula jobs (issue #123); apagar o schema `pgboss` do banco descartável antes da suíte resolve. Web, divergências design × contrato para o Caio decidir: divergências design × contrato para o Caio decidir (contrato primeiro, AD-008): (1) `GET /analysis` não traz "Resultado dos testes: 3 de 3 etapas" nem as "3 tentativas" da revisão da IA que as capturas 13-13 e 13-04 mostram; a tela omite os dois. (2) O termo do desafio (13-08) mostra repositório e escopos, mas `GET /challenge` em `NOT_STARTED` traz `repo: null` e `variant: null`. (3) `/v1/attempts/current/theory` não traz o estado por questão nem etiquetas de tema e nível; um `expiredIndexes` no contrato resolveria o mapa, e o resumo do painel diz "respondidas" a partir do `answeredCount`, que inclui expiradas. (4) O web não esconde o painel de quem não é admin; só reage ao 403. (5) Certificados e Alertas técnicos no admin ficam fora por decisão de produto (2026-12-10): nenhum ADM-* os pede, o design não tem as telas e o contrato não tem as listagens; precisam de spec, design e contrato antes de código. (6) resolvido no hook `useMe`; (7) O `/v1/me` não traz as notas por etapa. (8) `design/` segue sem a logo correta. (9) T7 e T8 seguem desmarcados até o Caio revisar os contratos. (10) resolvido no PR #111; (11) o `GET /defense` não traz notas por etapa, commit nem testes, então a tela omite os cards "Até aqui" e "Contexto usado pela IA" e o selo "Code challenge aprovado com 78" (13-14, 07); (12) o estado da defesa não traz o nome do candidato (avatar "AR") nem a trilha (breadcrumb); (13) o `GET /result` não traz "Testes das 3 etapas 60/60" (captura 08): a tela mostra só a revisão da IA (18/40). O `pdfUrl` só vem em `/v1/certificates/mine`, então "Baixar PDF" fica para a T83; (14) resolvido no PR #111; (15) a 08 mostra avatar e o menu "Avaliação atual" com as notas, que dependem do `AppShell` e do `/v1/me`; (16) `MyCertificate` não traz QR code nem os dados do painel "Assinatura digital" (estado 17): a tela do certificado omite os dois e mostra o `status`; (17) `VerificationEvidence.challenge` não traz o máximo da parte de testes ("60 de 60"), e `defense.turns` não traz o total de perguntas ("Mostrando 2 de 6"); (18) `signature.publicKeyUrl` vem relativo, e o web o monta como `/api` + caminho: o contrato deveria dizer a origem ou mandar URL absoluta; (19) sem regra na spec: um certificado revogado ou expirado continua com "Baixar PDF" na tela do certificado; refação para o Caio (contrato primeiro): (20) na 2ª janela, a defesa fica em `RETRY_AVAILABLE` até o clique ou volta para `AWAITING_START` com `tryNumber: 1`? O web aceita os dois; (21) o que `GET /analysis` responde depois que o desafio volta para `CHALLENGE`? (22) faltam exemplos nomeados de defesa em `RETRY_AVAILABLE`/`FAILED`, desafio em `FAILED` e análise reprovada; (23) a ATT-08 da spec não lista as voltas de refação que `attempt-state.ts` já implementa; (24) a nota mínima 60 está fixa em `theory/result-view.tsx` e nos dois `retry-view.tsx`: passar a ler `scoring.stageMinimum` do `GET /v1/config` quando a #57 existir; achados do teste no navegador, para o Caio (contrato primeiro): (25) para a mesma tentativa, a lista do admin mostra "3 sinais" (`signalCount`) e o detalhe "6 sinais" (`signals.items.length`): o contrato não diz o que o `signalCount` conta; (26) `POST /defense/start` não tem exemplo, e o Prism inventa um estado (0 perguntas, datas de 2019) que a tela mostra; (27) o exemplo `defesa` dá 3:12 para responder, mas o `modo-demo` de `GET /v1/config` diz 60 s por resposta
- **Uncommitted files**: none
- **Branch**: `feat/api-admin-t57-t60` (sai de `feat/api-teoria-t32-t33`)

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
- **Phase / Task**: T68 (template Data Engineer) feita, PR para a `develop` aberto. T65 entregue (PR #136), com o critério aberto até a T31. T48 em stand-by a pedido do Matheus (PR #19)
- **Completed**: T3, T10, T12, T44 a T47, T61 a T64 (trilha AI Engineer, PR #134), T65 (PR #136), T66 (trilha Full Stack, PR #137), T68 (trilha Data Engineer: ETL de CSVs para DuckDB como CLI; o grader lê o `warehouse.duckdb` em outro container; 21 testes caixa-preta, conferido também com Docker) e o CI do `ai/` (PR #36). O banco de questões da T65 (46 questões, com gabarito) está em `ProgramadoresSemPatria/repo-privado-matheus` (`ai-engineer/questions.yaml`, conferido igual ao arquivo local); o clone fica em `C:\Users\mathe\Projects\Skillproof\repo-privado-matheus`
- **In-progress** (file:line): none
- **Next step**: T67 e T69 (conteúdo Full Stack e Data Engineer). O `challenge.yaml` da Data Engineer usa os marcadores `{{delimiter}}`, `{{decimalSeparator}}` e `{{dateFormat}}`; os status válidos ficam só no `skillproof.config.json`. Nas duas: o `questions.yaml` de cada trilha vai para o repositório privado, em `full-stack/` e `data-engineer/`
- **Blockers**: O critério da T65 pede `pnpm content:sync` (T31, Caio). Para o Caio: a T31 lê `content/<trilha>/questions.yaml`, que no repositório público fica no `.gitignore`; o `deploy.yml` (T87) precisa clonar `ProgramadoresSemPatria/repo-privado-matheus` com uma credencial só de leitura (deploy key como secret) e copiar os bancos antes do sync; os testes usam `content/_example/questions.yaml`; as instruções da AI Engineer usam `{{maxOutputTokens}}`; no CHAL-10, a união dos `allowedFiles` das etapas 1 a N vale para as duas trilhas. `ANTHROPIC_API_KEY` ausente (T48). `EVALUATE_MODEL` e `INTERVIEW_MODEL` sem default. Divergência do 413 segue com o Caio
- **Uncommitted files**: a marcação da T8 no `tasks.md`, que é do Matheus, guardada em `git stash` ("T8 marcada pelo Matheus")
- **Branch**: feat/template-data-engineer
