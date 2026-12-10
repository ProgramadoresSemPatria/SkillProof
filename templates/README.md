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
| `POST /index` | `{"documents":[{"id","text"}]}` | `{"indexed":n}` |
| `POST /retrieve` | `{"query"}` | `{"chunks":[{"id","text","score"}]}` |
| `POST /answer` | `{"question"}` | campos da variante e `refused` |

Uma etapa não implementada responde 501 `{"error":"NOT_IMPLEMENTED"}`.

O modelo falso é servido pelo grader: com `LLM_URL`, o app envia
`POST {LLM_URL}/complete` com `{"prompt","maxTokens"}` e lê `{"text"}`. Assim o
grader controla as saídas inválidas e conta as chamadas.

### O que a plataforma grava ao criar o repositório (CHAL-03)

- `skillproof.config.json`, válido contra `skillproof.config.schema.json`.
- `STEPS.md` com os marcadores trocados: `{{variant}}`, `{{seed}}`, `{{topK}}`,
  `{{minScore}}`, `{{answerField}}`, `{{citationsField}}`, `{{maxAttempts}}` e
  `{{refusalMessage}}`.
