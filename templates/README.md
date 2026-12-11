# Templates do code challenge

Cada pasta `templates/<trilha>/` é publicada como o repositório-template da
trilha. `templates/_solutions/<trilha>/` tem a solução de referência e **fica
fora do que é publicado**: copie os arquivos dela por cima de `src/` para
conferir o grader.

## `ai-engineer`

### Interface que o grader testa (HTTP, porta 8000)

| Rota | Pedido | Resposta |
|---|---|---|
| `GET /health` | | `{"status":"ok"}` |
| `POST /index` | `{"documents":[{"id","text"}]}` (lista vazia limpa o índice) | `{"indexed":n}` |
| `POST /retrieve` | `{"query"}` | `{"chunks":[{"id","text","score"}]}` |
| `POST /answer` | `{"question"}` | campos da variante e `refused` |

Uma etapa não implementada responde 501 `{"error":"NOT_IMPLEMENTED"}`.

O modelo falso é servido pelo grader: com `LLM_URL`, o app envia
`POST {LLM_URL}/complete` com `{"prompt","maxTokens"}` e lê `{"text"}`. Assim o
grader controla as saídas inválidas e conta as chamadas.

### Dados do grader (CHAL-12)

`grader/datagen.py` gera, com `generate(seed, run_id)`, os documentos, as perguntas com o
documento esperado e as perguntas fora do assunto. A mesma seed e o mesmo run id dão os
mesmos dados. Com o embedding do template, o documento certo vem em primeiro e as perguntas
fora do assunto não se parecem com nenhum. Quem mudar `DIMENSIONS` ou a tokenização em
`src/embeddings.py` precisa mudar o `datagen.py` junto: os testes em `grader/unit/` acusam.

### Testes caixa-preta (CHAL-07, CHAL-12)

`grader/tests/step1` a `step3` falam com o app só por HTTP e servem o modelo falso.
Os testes de uma etapa não dependem das seguintes: quem está na etapa 2 passa sem a 3.
Rodar, com o app no ar e com `LLM_URL` apontando para o grader:

```bash
cd templates/ai-engineer/grader && APP_URL=http://127.0.0.1:8000 uv run pytest tests
```

| Variável | Padrão |
|---|---|
| `APP_URL` | `http://127.0.0.1:8000` |
| `GRADER_LLM_HOST`, `GRADER_LLM_PORT` | `0.0.0.0`, `9000` |
| `SKILLPROOF_CONFIG` | `../skillproof.config.json` |
| `RESULTS_PATH` | `skillproof-results.json` |
| `GITHUB_RUN_ID`, `GITHUB_SHA` | `local` |

O resultado traz as 3 etapas, e um teste que não chega a rodar conta como reprovado:

```json
{"seed": "…", "runId": "…", "sha": "…", "steps": [
  {"step": 1, "passed": 6, "total": 6,
   "tests": [{"name": "test_retrieves_top_k", "passed": true, "durationMs": 48}]}
]}
```

`uv run pytest` em `grader/` testa o próprio grader contra a referência, os stubs, as
etapas parciais e uma resposta fixa.

As variantes ficam dentro dos limites do schema (`topK` 2 a 7, `minScore` 0,1 a 0,3,
`maxAttempts` 2 a 5): fora deles os dados gerados não garantem que uma solução correta passe.

### Correção (CHAL-11, CHAL-12)

`.github/workflows/grade.yml` roda a cada push na `main` do repositório do candidato:
constrói a imagem do app (`Dockerfile.app`) e a do grader (`grader/Dockerfile.grader`),
liga as duas numa rede sem internet e publica o artefato `skillproof-results`, com ou sem
teste reprovado. Só o container do grader monta a pasta do resultado.

O workflow não usa `concurrency`: a API recusa run cancelado, e cada SHA precisa do seu.

### O que a plataforma grava ao criar o repositório (CHAL-03)

- `skillproof.config.json`, válido contra `skillproof.config.schema.json`.
- `STEPS.md` com os marcadores trocados: `{{variant}}`, `{{seed}}`, `{{topK}}`,
  `{{minScore}}`, `{{answerField}}`, `{{citationsField}}`, `{{maxAttempts}}` e
  `{{refusalMessage}}`.

## `full-stack`

API de reservas de salas em TypeScript, rodada pelo Node 24 removendo os tipos (sem build
nem framework). `src/server.ts`, `src/config.ts`, `src/errors.ts`, `src/store.ts` e
`src/types.ts` são protegidos; o candidato implementa `src/validation.ts`,
`src/reservations.ts`, `src/conflicts.ts` e `src/idempotency.ts`.

### Interface que o grader testa (HTTP, porta 8000)

| Rota | Pedido | Resposta |
|---|---|---|
| `GET /health` | | `{"status":"ok"}` |
| `POST /reset` | `{"rooms":[{"id","name"}]}` | `{"rooms":n}`; apaga reservas e chaves |
| `POST /reservations` | `{"roomId","guest","start","end"}`, header `Idempotency-Key` opcional | `201` com a reserva (`id`, os 4 campos, datas ISO em UTC) |
| `GET /reservations` | `?roomId=` opcional | `{"reservations":[...]}` por `start` |
| `DELETE /reservations/:id` | | `204` |

Erros saem como `{"error": código, ...detalhes}`: `400 VALIDATION_ERROR` com `field`,
`404 ROOM_NOT_FOUND`, `409 RESERVATION_CONFLICT` com `conflictId`, `404 NOT_FOUND` e
`422 IDEMPOTENCY_KEY_REUSED`. Uma etapa não implementada responde 501
`{"error":"NOT_IMPLEMENTED"}`.

### Dados e testes (CHAL-07, CHAL-12)

`grader/datagen.py` gera, com `generate(seed, run_id)`, as salas, as pessoas e o dia da
execução. `grader/tests/step1` a `step3` (8, 5 e 5 testes) falam com o app só por HTTP e
gravam o `skillproof-results.json` no mesmo formato da trilha AI Engineer. Os testes de uma
etapa não dependem das seguintes. Rodar, com o app no ar:

```bash
cd templates/full-stack/grader && APP_URL=http://127.0.0.1:8000 uv run pytest tests
```

`uv run pytest` em `grader/` testa o próprio grader com o Node do PATH (22.6 ou mais novo)
contra a referência (`templates/_solutions/full-stack/`), os stubs, as etapas parciais, uma
resposta fixa e os limites das variantes.

As variantes ficam dentro dos limites do schema (`slotMinutes` 15 ou 30,
`maxDurationMinutes` 120, 180 ou 240, `openHour` 6 a 10, `closeHour` 17 a 22,
`bufferMinutes` 0, 15, 30 ou 60): os testes montam horários a partir desses valores e
supõem esses limites.

### Correção

O `.github/workflows/grade.yml` é o da trilha AI Engineer, sem o `LLM_URL`.

### O que a plataforma grava ao criar o repositório (CHAL-03)

- `skillproof.config.json`, válido contra `skillproof.config.schema.json`.
- `STEPS.md` com os marcadores trocados: `{{variant}}`, `{{seed}}`, `{{slotMinutes}}`,
  `{{maxDurationMinutes}}`, `{{openHour}}`, `{{closeHour}}` e `{{bufferMinutes}}`.
