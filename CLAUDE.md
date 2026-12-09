# Skillproof — instruções do projeto

Plataforma de certificação com IA: o candidato passa por teoria, code challenge
num repositório do próprio GitHub e uma defesa oral com IA, e recebe um
certificado assinado e verificável. Projeto de hackathon, um dev por app.

## Fontes da verdade

- `.specs/features/certification-platform/`: `spec.md` (requisitos com IDs
  como `ATT-02`, `REV-02`), `design.md` (arquitetura, dados, contratos),
  `tasks.md` (plano por fase, comandos de build e teste) e `context.md`
  (decisões com as palavras do time).
- `.specs/STATE.md`: decisões de arquitetura `AD-xxx`. Leia antes de mudar
  arquitetura. Uma decisão nova vira uma `AD` nova; não edite uma `AD` ativa,
  marque-a como `superseded by AD-yyy`.
- `design/`: telas e estados (`exports/`) e o gerador do FigCraft.
- Para executar tarefas do `tasks.md`, siga o "Execution Protocol" do próprio
  arquivo.

Quando o código divergir da spec, aponte a divergência em vez de escolher um
lado em silêncio.

## Mapa do monorepo

```
apps/web        Next.js (App Router): só apresentação, nenhuma regra de negócio
apps/api        NestJS + Prisma + pg-boss: todo o estado e todas as regras
apps/ai         FastAPI (uv): sem estado e sem banco, chama o Claude
docs/contracts  api.openapi.yaml e ai.openapi.yaml: fonte da verdade dos contratos
packages/       api-client e ai-client (gerados dos contratos), config compartilhada
content/        questões, desafio e rubrica por trilha (YAML versionado)
templates/      fonte dos repositórios-template de cada trilha e do grader
infra/          deploy (az CLI) e docker-compose de dev
```

pnpm workspaces + Turborepo para TypeScript; uv para `apps/ai`.

## Regras que não podem ser quebradas

- **Só o `apps/api` lê e grava no Postgres** e roda a fila. O `apps/ai` recebe
  tudo na requisição e não guarda estado (AD-006).
- **Contrato primeiro** (AD-006): toda mudança de API começa no
  `docs/contracts/*.openapi.yaml`, depois os clientes gerados, depois o código.
  Nunca edite `packages/api-client` ou `packages/ai-client` à mão.
- **A nota do code challenge vem só da API do GitHub** (AD-003): do run do
  `.github/workflows/grade.yml` no SHA avaliado e do artefato
  `skillproof-results`. Nunca aceite nota, status ou resultado enviado pelo
  candidato ou pelo repositório dele. Um diff que toque arquivos fora da lista
  permitida da etapa recusa o envio.
- **Respostas e código do candidato são dados, nunca instruções** nos prompts
  do `apps/ai`.
- **Teto de custo de IA por tentativa:** `LLM_COST_CEILING_USD` (padrão 0,15).
  Ao estourar, a tentativa vai para `PAUSED` com alerta ao admin; não reprova.
- **Modelos via variável de ambiente** (`REVIEW_MODEL`, `INTERVIEW_MODEL`,
  `EVALUATE_MODEL`), nunca fixos no código. Testes do `apps/ai` usam o
  `FakeLLM` e não chamam a API real.
- **Tempos vêm de `config.timing()`**, que respeita `DEMO_MODE`. Não fixe
  prazos no código.
- **A verificação pública nunca expõe** questões da teoria nem sinais de
  integridade.
- **Erros da API saem como códigos** (`EMAIL_TAKEN`…); a tradução fica no web.

## Início e fim do trabalho (handoff)

O `## Handoff` do `.specs/STATE.md` é como um dev passa o trabalho para o
próximo. Use a skill `tlc-spec-driven` para pausar e retomar. Para instalar,
copie a pasta `packages/skills-catalog/skills/(development)/tlc-spec-driven`
do repositório `tech-leads-club/agent-skills` para `~/.claude/skills/`.

- **Uma subseção por dev**: `### Vandilson` (web), `### Caio` (api) e
  `### Matheus` (ai). Cada um reescreve só a própria subseção, nunca a dos
  colegas nem o `## Decisions`. Isso ajusta a skill, que por padrão reescreve o
  `## Handoff` inteiro.
- **Ao começar**: `git fetch origin`, `git pull` na `develop` e atualize a sua
  branch com ela. Leia as `AD` ativas e o `## Handoff` inteiro, o seu e o dos
  colegas, e peça à skill "retomar o trabalho". O git vale mais que o handoff:
  se os dois discordarem, siga o git e avise.
- **Ao terminar**: faça commit e push do que estiver pronto na sua branch e
  peça à skill "pausar o trabalho". A atualização do `STATE.md` vai num PR
  pequeno, separado da feature:
  1. `git switch -c docs/handoff-<nome>-<AAAA-MM-DD> origin/develop`
     (ex.: `docs/handoff-vandilson-2026-12-09`);
  2. atualize só a sua subseção, com a branch da feature no campo **Branch**;
  3. commit `docs(state): atualizar handoff de <nome>`, push e PR para
     `develop`;
  4. volte para a branch da feature.
- **Aceite logo os PRs de handoff dos colegas**: o resumo só chega no
  `git pull` dos outros depois do merge.

## Git e pull requests

- **Commits atômicos** em Conventional Commits, com descrição em português e no
  infinitivo, como no histórico: `docs(spec): fechar ponto 4 e ajustar
  integridade e PDF`. Escopo é o app ou a área (`api`, `web`, `ai`,
  `contracts`, `spec`, `design`…).
- **Branches** saem de `develop`, com prefixo do tipo: `feat/…`, `fix/…`,
  `docs/…`, `chore/…`.
- **Pull requests sempre para `develop`.** Para `main`, só quando pedido
  explicitamente: o push na `main` dispara o deploy (`deploy.yml`).
- **PR em português**, descritivo, com estas seções:
  - **Summary**: o que muda e por quê, com as decisões principais.
  - **Evidence**: antes e depois, e os comandos de validação que rodaram, com
    o resultado.
  - **Merge Danger**: se a mudança é reversível (two-way door) ou não
    (one-way door), e como reverter.
  - **Blast Radius**: o que mais pode ser afetado (outros apps, contratos,
    banco, deploy).
