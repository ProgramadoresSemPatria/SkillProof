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

### AD-009
- **Decision**: Os repositórios-template das trilhas (AD-002) são publicados pelo `templates/publish.sh` na conta pessoal `matheuscostabeber`, como `skillproof-template-<trilha>`, públicos. As soluções de referência e os `test_blackbox.py` do grader ficam no repositório privado `ProgramadoresSemPatria/repo-privado-matheus`, junto dos bancos de questões, e saem do monorepo público.
- **Reason**: Ninguém do time pode criar repositório na organização. O template precisa ser público, porque o repositório do candidato é criado com o token dele, que não lê repositório privado da organização. As soluções no monorepo público entregavam a resposta do code challenge.
- **Trade-off**: Os templates dependem de uma conta pessoal até um admin transferi-los para a organização; o GitHub redireciona o endereço antigo. Conferir o grader exige copiar as soluções do repositório privado. As soluções continuam no histórico do git do monorepo, anterior a esta decisão.
- **Scope**: `templates/`, a configuração do backend que aponta para o template de cada trilha (`challenge.provision`) e o repositório privado.
- **Date**: 2026-12-11
- **Status**: active

## Handoff

### Vandilson

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: integração web × backend real (2026-12-11): conta, trilhas e teoria testadas no navegador contra a API local. A Phase 8 do back (T21, T54 a T56) está na `develop` (PR #145). As T36 a T43 (desafio de código, #125) seguem com o Caio, e sem elas o fluxo real para na etapa do desafio
- **Completed**: PR #145 (certificado, PDF e verificação pública: T21, T54 a T56), PR #150 (exemplos nomeados da T7, do Caio, revisado por mim), PR #157 (contrato e API: `theory/start` responde 503 `SERVICE_UNAVAILABLE` quando a trilha tem menos de 40 questões ativas) e PR #158 (web: signup vazio mostra todos os erros, timeout de 10 s no `GET /me`, guarda de StrictMode no `useMe` e na teoria, nome acessível dos radios de trilha, link "Pular para o conteúdo" e tela própria para o 503 da teoria). Todos mergeados na `develop`, com CI verde. Teste no navegador: signup, login, logout, sessão, `/tracks`, início da tentativa e a teoria inteira (15 questões) passaram contra o backend real; as respostas de conta e tentativa bateram com o contrato. Como subir o ambiente: `pnpm --dir backend build` e `node --env-file=.env dist/main.js` (o `start:dev` usa `tsx`, que não emite metadados de decorator, e a injeção do Nest falha); `API_URL=http://localhost:3001 pnpm --dir frontend dev`; o `.env` do backend precisa de `GITHUB_*`, `CERT_SIGNING_KEY*`, `AI_SERVICE_URL` e `LLM_COST_CEILING_USD` do `.env.example`; o banco de questões de verdade fica fora do repositório, então o dev só roda teoria com questões falsas sincronizadas por `content:sync <dir>` (40 ou mais por trilha)
- **In-progress** (file:line): none
- **Next step**: integrar análise, defesa, resultado e certificado assim que as T36 a T43 (Caio) existirem; até lá só o mock do Prism cobre essas telas. Em aberto: (D5) reusar um refresh token antigo devolve 401, mas o refresh novo continua válido; ninguém conferiu se a spec exige revogar a cadeia (`session.service.ts`); sem teste em execução: a expiração real do access token e a repetição do web após o 401, o idioma `en` no navegador, o GitHub conectado e as falhas do `/me` fora de `/tracks`; `GET /v1/certificates/mine` não existe no back (T83 no web, sem task no back). Em aberto da revisão da #145 (nenhum bloqueia): (M2) a troca de chave invalida todos os certificados; (M3) tentativa sem sessões completas derruba a verificação com 500; (M4) a linha do tempo repassa `data` cru dos eventos permitidos (VER-11); (L2) o PDF também sai para certificado revogado ou expirado; (L3) Helvetica não renderiza nomes fora de Latin-1 e não há `Cache-Control: private`; (L4) faltam testes de colisão do código SKP e de dois `issue` concorrentes. O deploy e o `ci-backend.yml` precisam receber `CERT_SIGNING_KEY` e `CERT_SIGNING_KEY_ID` (chave própria, nunca a do `.env.example`)
- **Blockers**: back: o e2e `THEO-05` do #119 falha quando a fila `pg-boss` do banco de e2e acumula jobs (issue #123); apagar o schema `pgboss` do banco descartável antes da suíte resolve. Web, divergências design × contrato para o Caio decidir: divergências design × contrato para o Caio decidir (contrato primeiro, AD-008): (1) `GET /analysis` não traz "Resultado dos testes: 3 de 3 etapas" nem as "3 tentativas" da revisão da IA que as capturas 13-13 e 13-04 mostram; a tela omite os dois. (2) O termo do desafio (13-08) mostra repositório e escopos, mas `GET /challenge` em `NOT_STARTED` traz `repo: null` e `variant: null`. (3) `/v1/attempts/current/theory` não traz o estado por questão nem etiquetas de tema e nível; um `expiredIndexes` no contrato resolveria o mapa, e o resumo do painel diz "respondidas" a partir do `answeredCount`, que inclui expiradas. (4) O web não esconde o painel de quem não é admin; só reage ao 403. (5) Certificados e Alertas técnicos no admin ficam fora por decisão de produto (2026-12-10): nenhum ADM-* os pede, o design não tem as telas e o contrato não tem as listagens; precisam de spec, design e contrato antes de código. (6) resolvido no hook `useMe`; (7) O `/v1/me` não traz as notas por etapa. (8) `design/` segue sem a logo correta. (9) T7 e T8 seguem desmarcados até o Caio revisar os contratos. (10) resolvido no PR #111; (11) o `GET /defense` não traz notas por etapa, commit nem testes, então a tela omite os cards "Até aqui" e "Contexto usado pela IA" e o selo "Code challenge aprovado com 78" (13-14, 07); (12) o estado da defesa não traz o nome do candidato (avatar "AR") nem a trilha (breadcrumb); (13) o `GET /result` não traz "Testes das 3 etapas 60/60" (captura 08): a tela mostra só a revisão da IA (18/40). O `pdfUrl` só vem em `/v1/certificates/mine`, então "Baixar PDF" fica para a T83; (14) resolvido no PR #111; (15) a 08 mostra avatar e o menu "Avaliação atual" com as notas, que dependem do `AppShell` e do `/v1/me`; (16) `MyCertificate` não traz QR code nem os dados do painel "Assinatura digital" (estado 17): a tela do certificado omite os dois e mostra o `status`; (17) `VerificationEvidence.challenge` não traz o máximo da parte de testes ("60 de 60"), e `defense.turns` não traz o total de perguntas ("Mostrando 2 de 6"); (18) `signature.publicKeyUrl` vem relativo, e o web o monta como `/api` + caminho: o contrato deveria dizer a origem ou mandar URL absoluta; (19) sem regra na spec: um certificado revogado ou expirado continua com "Baixar PDF" na tela do certificado; refação para o Caio (contrato primeiro): (20) na 2ª janela, a defesa fica em `RETRY_AVAILABLE` até o clique ou volta para `AWAITING_START` com `tryNumber: 1`? O web aceita os dois; (21) o que `GET /analysis` responde depois que o desafio volta para `CHALLENGE`? (22) resolvido no PR #150 (exemplos `defesa-refazer`, `defesa-reprovada`, `desafio-reprovado` e `analise-reprovada`); (23) a ATT-08 da spec não lista as voltas de refação que `attempt-state.ts` já implementa; (24) a nota mínima 60 está fixa em `theory/result-view.tsx` e nos dois `retry-view.tsx`: passar a ler `scoring.stageMinimum` do `GET /v1/config` quando a #57 existir; achados do teste no navegador, para o Caio (contrato primeiro): (25) para a mesma tentativa, a lista do admin mostra "3 sinais" (`signalCount`) e o detalhe "6 sinais" (`signals.items.length`): o contrato não diz o que o `signalCount` conta; (26) resolvido no PR #150 (exemplo `gerando-primeira-pergunta`); (27) o exemplo `defesa` dá 3:12 para responder, mas o `modo-demo` de `GET /v1/config` diz 60 s por resposta; (28) o exemplo `desafio-reprovado` (PR #150) mostra `FAILED` com `closed.reason: DEADLINE` e o passo aberto ainda `IN_PROGRESS`; o `GET /challenge` ainda não existe (`backend/src/challenge/` só tem `domain/submission.ts`), então o contrato não diz como o serviço monta `steps` depois do fechamento: decidir ao implementar a T36 a T43 (Caio); achados da integração (2026-12-11): (29) `/tracks` ainda deixa escolher FULL_STACK e DATA_ENGINEER, que no dev não têm questões; com o #157 a teoria mostra o aviso, mas falta decisão de produto sobre esconder ou marcar essas trilhas até haver conteúdo; (30) `SERVICE_UNAVAILABLE` é o código do 503 e também o fallback de qualquer 500: o web só distingue "trilha vazia" de "erro interno" pelo status; (31) `/signup` e `/login` com sessão ativa não redirecionam, por decisão do `context.md:245` (só o 401 do cliente protege as rotas); o atalho fica para uma task futura (`tasks.md:2042`); (32) `EMAIL_TAKEN` aparece como "E-mail ou senha inválidos" por anti-enumeração (AUTH-03), decisão mantida; (33) o limite de login é de 10 por minuto por IP: testes em paralelo na mesma máquina se bloqueiam
- **Uncommitted files**: none
- **Branch**: `develop`

### Caio

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: #149 (o `backend` repetia 3 vezes a chamada ao `ai` depois de um 413), PR #152 para a `develop` aberto. Revisão do contrato api ↔ ai (T8) feita: o PR #148 do Matheus foi aprovado
- **Completed**: revisão do `ai/contracts/ai.openapi.yaml` contra o design (PR #148, aprovado), aberta a #149 a partir dela, e a correção no PR #152. Nele, `AiCallError.retryable` é `false` só para o 413, e `JobsService.work` pausa a tentativa na primeira falha desse tipo, sem reenviar o job. O alerta continua `AI_UNAVAILABLE`, porque `AdminAlert.kind` é uma lista fechada no `api.openapi.yaml`, e a mensagem traz `ai 413 PAYLOAD_TOO_LARGE`. Validação local: `tsc --noEmit`, `eslint .` e 183 testes unitários. O e2e novo (`test/jobs-pause.e2e-spec.ts`) não rodou localmente e fica para o CI. Revisão `open-code-review-delegate`: 3 de 3 arquivos, 0 achados
- **In-progress** (file:line): none
- **Next step**: acompanhar o check `backend` do PR #152 e marcar na #149 o item do teste quando ele passar. Depois do merge, fechar a #149 à mão: o `Closes #149` não fecha issues em PR para a `develop`. A entrega parcial da #72 (`chore/api-versionamento-72`, PRs #80 e #85, commit local `a49f2ef`) segue pendente
- **Blockers**: o check `backend` falha nos PRs #148 e #150 em `test/defense-evaluation.e2e-spec.ts` ("REV-06 a avaliação com nota diferente da soma…", esperava `EVALUATING`), segundo a outra sessão local; pode falhar também no #152. Nesta máquina, o CI não roda localmente (sem `pnpm` e `uv` no PATH)
- **Uncommitted files**: none
- **Branch**: fix/backend-413-sem-retry-149

### Matheus

- **Feature**: certification-platform (`.specs/features/certification-platform/`)
- **Phase / Task**: T48 (eval de qualidade da revisão), retomada. Falta rodar o eval com a API real e registrar a decisão Haiku/Sonnet. A T91 (nova versão do desafio das 3 trilhas) fica para antes do lançamento real
- **Completed**: T3, T8, T10, T12, T44 a T47, T61 a T69 (PRs #134, #136, #137, #139, #141, #142, #144 e #148) e o CI do `ai/` (PR #36). Da T48 já existem, desde o PR #19, `ai/evals/run_eval.py` e as 10 soluções ordenadas de `ai/evals/samples.py`. No PR #156 (AD-009): as soluções de referência e os `test_blackbox.py` saíram do monorepo público para o `repo-privado-matheus` (commit `89ccb84`, com o `instalar-solucoes.sh` que as copia de volta, no `.gitignore`), e o `templates/publish.sh` publicou os 3 templates, públicos e marcados como template: `matheuscostabeber/skillproof-template-ai-engineer`, `-full-stack` e `-data-engineer`. O grader deu o mesmo resultado antes e depois (16, 16 e 21 passed), e o `grade.yml` de cada template publicado constrói as imagens e publica o artefato (stubs com 0 em todas as etapas). As soluções antigas seguem no histórico público: risco aceito no `design.md`, mitigado pela T91
- **In-progress** (file:line): none
- **Next step**: rodar `uv run python -m evals.run_eval --model claude-haiku-5-5 --model claude-sonnet-5-5 --runs 2` em `ai/`, com `ANTHROPIC_API_KEY`. Se o Haiku mantiver a ordem, a revisão fica no Haiku 5.5; se não, passa para o Sonnet 5.5 (D2-Q5). Registrar a decisão no `context.md` e marcar a T48. Para conferir o grader nesta ou em outra máquina, rodar antes o `instalar-solucoes.sh` do repositório privado
- **Blockers**: `ANTHROPIC_API_KEY` ausente nesta máquina (T48). Para o Caio: o `challenge.provision` precisa apontar para os 3 repositórios-template da AD-009, de preferência por variável de ambiente, porque eles podem ir para a organização depois; o `deploy.yml` (T87) precisa clonar `ProgramadoresSemPatria/repo-privado-matheus` com uma credencial só de leitura e copiar os três bancos antes do sync; as instruções da AI Engineer usam `{{maxOutputTokens}}`; no CHAL-10, a união dos `allowedFiles` das etapas 1 a N vale para as três trilhas. No `ai`: o limite de 2 MB só olha o `Content-Length`, e um pedido sem esse header passa (o `backend` sempre o manda). `EVALUATE_MODEL` e `INTERVIEW_MODEL` sem default
- **Uncommitted files**: none
- **Branch**: feat/eval-qualidade-t48
