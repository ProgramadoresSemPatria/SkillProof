# Contratos

Fonte da verdade dos contratos HTTP entre os apps (AD-006, `.specs/STATE.md`).

| Arquivo | Quem chama → quem responde | Gera | Teste de contrato |
| --- | --- | --- | --- |
| [`api.openapi.yaml`](api.openapi.yaml) | `apps/web` → `apps/api` | `packages/api-client` e o mock (Prism) | `apps/api/test/contract.e2e-spec.ts` (T11, T89) |
| [`ai.openapi.yaml`](ai.openapi.yaml) | `apps/api` → `apps/ai` | `packages/ai-client` | `apps/ai/tests/test_contract.py` (T12) |

**Mudou o contrato? Comece pelo YAML.** O CI compara o OpenAPI gerado pelo código com estes arquivos e mostra quem ficou para trás.

## ⚠️ Decisão pendente para o Matheus (T47)

**Onde fica a rubrica da defesa** (DEF-08: compreensão do código 25%, justificativa 25%, conceitos 20%, problemas 15%, melhorias 15%)? Decidir antes de implementar o `/v1/defense/evaluate`.

O `design.md` se contradiz. Em "Conteúdo versionado", a rubrica da defesa "fica no `apps/ai`", mas a interface do `/v1/defense/evaluate` recebe `rubric`. O `ai.openapi.yaml` segue a interface: `rubric` é obrigatório no pedido, com os 5 critérios e o `weight` de cada um.

| Opção | O que muda | A favor |
| --- | --- | --- |
| **A) A rubrica fica no `apps/ai`** | Tirar `rubric` do `DefenseEvaluateRequest` no `ai.openapi.yaml` | É a mesma nas três trilhas; o `apps/ai` já guarda a base comum da revisão de código |
| **B) A rubrica vem do `apps/api`** | Manter o contrato; corrigir a frase do `design.md` | Os pesos ficam num lugar só, junto da nota final que o `apps/api` calcula |

Seja qual for a escolha:

1. o `ai.openapi.yaml` e o `design.md` mudam juntos, antes do código (AD-006);
2. a decisão é registrada no `context.md`;
3. esta seção sai do README, e a marcação "pendente: ver nota no T47" sai do `design.md`.

Detalhes na nota do **T47** em `.specs/features/certification-platform/tasks.md`.

## Validar

```bash
npx @redocly/cli lint docs/contracts/api.openapi.yaml docs/contracts/ai.openapi.yaml
```

O lint também valida cada exemplo contra o schema. As exceções conscientes ficam em `.redocly.lint-ignore.yaml`, na raiz do repositório: OAuth só responde com redirect 302, health/config/chave pública não têm erro 4xx e não há licença definida.

## Mock para o front

```bash
npx @stoplight/prism-cli mock docs/contracts/api.openapi.yaml -p 4010
# depois do T9: pnpm mock:api
```

Escolha o estado de tela pelo header `Prefer`:

```bash
curl -H 'Cookie: access_token=x' -H 'Prefer: example=dashboard-carencia' localhost:4010/v1/me
curl -H 'Prefer: code=404, example=verificacao-nao-encontrado' localhost:4010/v1/verify/SKP-0000-0000
```

As rotas autenticadas exigem o cookie `access_token`, mas no mock qualquer valor serve.

## Convenções

- Prefixo `/v1`, exceto `/.well-known/skillproof-signing-key` e `/webhooks/github`.
- JSON em camelCase; enums em `UPPER_SNAKE`; datas ISO-8601 UTC.
- Sessão em cookies `httpOnly` (`access_token` e `refresh_token`); sem header `Authorization`.
- Erros no formato RFC 9457 (`application/problem+json`), com `code` estável. O web traduz pelo `code`.
- Ações que vão para a fila (pg-boss) devolvem `202` com o estado atual; o web acompanha pelo `GET`.
- Prazos vêm como `deadlineAt` mais `serverTime`; o web calcula o tempo restante sem confiar no relógio local. Em `PAUSED`, os `deadlineAt` vêm `null` e o tempo congelado está em `/v1/me` → `activeAttempt.paused.frozenRemainingSeconds` (ATT-10).
- `/attempts/current/...` é a tentativa ativa ou, se não houver, a última encerrada.
- Conteúdo (questões, instruções, critérios, perguntas da IA) vem no idioma do `Accept-Language`.
- `POST /webhooks/github` tem a tag `internal` e `x-internal: true`. O gerador do `api-client` deve ignorá-la.
- Dados de exemplo repetidos ficam em `x-fixtures`, no topo do `api.openapi.yaml`, como âncoras YAML (`&nome` e `*nome`). O `$ref` não funciona dentro de valores de exemplo.

## Estado de tela → endpoint → exemplo

Os nomes dos exemplos são os nomes dos arquivos de `design/exports/`, sem o número.

| Tela (`design/exports/`) | Endpoint | Exemplo (`Prefer: example=`) |
| --- | --- | --- |
| `01-landing` | `GET /v1/me` → 401 (visitante) | `nao-autenticado` (com `Prefer: code=401`) |
| `02-cadastro` | `POST /v1/auth/signup` | `cadastro`, `email-duplicado`, `senha-curta`, `erro-validacao` |
| `03-escolha-trilha` | `GET /v1/me` | `escolha-trilha`, `escolha-trilha-sem-github` |
| `04-teoria` | `GET /v1/attempts/current/theory` | `teoria` |
| `05-code-challenge` | `GET /v1/attempts/current/challenge` | `code-challenge` |
| `06-envio-recusado` | `GET /v1/attempts/current/challenge` | `envio-recusado` |
| `07-defesa` | `GET /v1/attempts/current/defense` | `defesa` |
| `08-resultado` | `GET /v1/attempts/current/result` | `resultado` |
| `09-certificado-pdf` | `GET /v1/certificates/{code}/pdf` | - (binário) |
| `10-verificacao-publica` | `GET /v1/verify/{code}` | `verificacao-publica` |
| `13-estados-00-login-bloqueado` | `POST /v1/auth/login` → 423 | `login-bloqueado` |
| `13-estados-01-dashboard-em-andamento` | `GET /v1/me` | `dashboard-em-andamento` |
| `13-estados-02-dashboard-carencia` | `GET /v1/me` | `dashboard-carencia` |
| `13-estados-03-dashboard-certificado` | `GET /v1/me` | `dashboard-certificado` |
| `13-estados-04-tentativa-pausada` | `GET /v1/me` | `tentativa-pausada` |
| `13-estados-05-teoria-questao-expirada` | `GET /v1/attempts/current/theory` | `teoria-questao-expirada` |
| `13-estados-06-teoria-refazer` | `GET /v1/attempts/current/theory` | `teoria-refazer` |
| `13-estados-07-teoria-aprovada` | `GET /v1/attempts/current/theory` | `teoria-aprovada` |
| `13-estados-08-desafio-termo` | `GET /v1/attempts/current/challenge` | `desafio-termo` |
| `13-estados-09-desafio-criando-repo` | `GET /v1/attempts/current/challenge` | `desafio-criando-repo` |
| `13-estados-10-desafio-erro-repo` | `GET /v1/attempts/current/challenge` | `desafio-erro-repo` |
| `13-estados-11-desafio-aguardando-pipeline` | `GET /v1/attempts/current/challenge` | `desafio-aguardando-pipeline` |
| `13-estados-12-desafio-encerrado` | `GET /v1/attempts/current/challenge` | `desafio-encerrado` |
| `13-estados-13-analisando-codigo` | `GET /v1/attempts/current/analysis` | `analisando-codigo` |
| `13-estados-14-defesa-liberada` | `GET /v1/attempts/current/defense` | `defesa-liberada` |
| `13-estados-15-avaliando-defesa` | `GET /v1/attempts/current/defense` | `avaliando-defesa` |
| `13-estados-16-resultado-reprovado` | `GET /v1/attempts/current/result` | `resultado-reprovado` |
| `13-estados-17-certificado-no-app` | `GET /v1/certificates/mine` | `certificado-no-app` |
| `13-estados-18-admin-tentativas` | `GET /v1/admin/attempts` | `admin-tentativas` |
| `13-estados-19-admin-detalhe` | `GET /v1/admin/attempts/{id}` | `admin-detalhe` |
| `13-estados-20-admin-revogar` | `POST /v1/admin/certificates/{code}/revoke` | `admin-revogar` |
| `13-estados-21-verificacao-revogado` | `GET /v1/verify/{code}` | `verificacao-revogado` |
| `13-estados-22-verificacao-expirado` | `GET /v1/verify/{code}` | `verificacao-expirado` |
| `13-estados-23-verificacao-assinatura-invalida` | `GET /v1/verify/{code}` | `verificacao-assinatura-invalida` |
| `13-estados-24-verificacao-nao-encontrado` | `GET /v1/verify/{code}` → 404 | `verificacao-nao-encontrado` |

Estados da tabela "Screens" da spec que não têm PNG também têm exemplo:

| Estado | Endpoint | Exemplo |
| --- | --- | --- |
| Etapa recusada por testes falhando (CHAL-13) | `GET .../challenge` | `etapa-recusada-testes` |
| Pipeline não encontrado (CHAL-24) | `GET .../challenge` | `pipeline-nao-encontrado` |
| Desafio reprovado pela 1ª vez, pode refazer (ATT-06, CHAL-19) | `GET .../challenge` | `desafio-refazer` |
| Teoria não iniciada | `GET .../theory` | `teoria-nao-iniciada` |
| Teoria reprovada pela 2ª vez (ATT-07) | `GET .../theory` | `teoria-reprovada` |
| Análise concluída ou pausada | `GET .../analysis` | `analise-concluida`, `analise-pausada` |
| Defesa concluída | `GET .../defense` | `defesa-concluida` |
| Reprovado duas vezes numa etapa | `GET .../result` | `reprovado-na-etapa` |
| Tentativa criada | `POST /v1/attempts` | `tentativa-criada` |

Erros com exemplo: `em-carencia`, `tentativa-ativa`, `ja-certificado`, `github-nao-conectado`, `questao-expirada`, `pergunta-expirada`, `etapa-nao-atual`, `etapa-indisponivel` (`STAGE_NOT_AVAILABLE`, GET de uma etapa ainda não alcançada), `credenciais-invalidas`, `transicao-invalida` e `tentativa-pausada`.

## O que o contrato acrescenta ao design

Decisões tomadas ao escrever o contrato (registradas em `context.md`, "Contratos"):

- **`POST /v1/attempts/current/theory/start`:** inicia a teoria (sorteio e timer da 1ª questão) e é o "Refazer a teoria". Sem ele, o timer começaria ao criar a tentativa.
- **`lastPush.pipeline`** no `GET .../challenge` e no `/me`: a API lê o resultado do `grade.yml` a cada `workflow_run`, **só para exibir** ("4 de 7 testes passando"). A decisão da etapa continua no envio (CHAL-12).
- **Verificação:** evidências presentes com `VALID` e `EXPIRED`; `null` com `REVOKED` e `INVALID_SIGNATURE`, como nas telas 13-estados-21 e 23.
- **Envio de etapa sem push registrado** não é erro: a API usa o SHA da branch padrão via Octokit (CHAL-21).
- **Login com credenciais inválidas** devolve a mesma resposta para e-mail inexistente e senha errada (sem contador de tentativas restantes).
- Campos de modelagem que o design não detalhava: `eligibility` no `/me`, `serverTime`, `StageProgress` da barra lateral, `revertCommand` no envio recusado, `summary` da revisão e `turnAssessments` da avaliação da defesa (a frase "Avaliação" por pergunta na verificação), e `previousQuestions` no pedido de pergunta da defesa (DEF-12).
