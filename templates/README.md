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

### Dados do grader (CHAL-12)

`grader/datagen.py` gera, com `generate(seed, run_id)`, os documentos, as perguntas com o
documento esperado e as perguntas fora do assunto. A mesma seed e o mesmo run id dão os
mesmos dados. Com o embedding do template, o documento certo vem em primeiro e as perguntas
fora do assunto não se parecem com nenhum. Quem mudar `DIMENSIONS` ou a tokenização em
`src/embeddings.py` precisa mudar o `datagen.py` junto: os testes em `grader/unit/` acusam.

### O que a plataforma grava ao criar o repositório (CHAL-03)

- `skillproof.config.json`, válido contra `skillproof.config.schema.json`.
- `STEPS.md` com os marcadores trocados: `{{variant}}`, `{{seed}}`, `{{topK}}`,
  `{{minScore}}`, `{{answerField}}`, `{{citationsField}}`, `{{maxAttempts}}` e
  `{{refusalMessage}}`.
