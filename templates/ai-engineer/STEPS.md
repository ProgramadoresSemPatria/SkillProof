# Assistente de perguntas sobre a política de reembolso

Variante `{{variant}}` · seed `{{seed}}`

Você tem 1 hora para fazer as 3 etapas, na ordem. Cada etapa só aceita mudanças
nos arquivos listados nela. Um envio que toque outro arquivo é recusado. Depois
de cada push, use "Enviar etapa N" na plataforma.

Os valores desta variante também estão em `skillproof.config.json`. Leia-os de
lá (`src/config.py`), não os fixe no código: os testes geram dados novos a cada
execução.

## Etapa 1: Busca nos documentos

Implemente `VectorIndex` em `src/index.py` e `retrieve()` em `src/retriever.py`.

- Gere os vetores com `embed()` de `src/embeddings.py`.
- Devolva no máximo **{{topK}}** trechos, do maior score para o menor.
- Descarte trechos com score abaixo de **{{minScore}}**.

Arquivos permitidos: `src/retriever.py`, `src/index.py`, `tests/test_mine_*.py`

## Etapa 2: Resposta com citações

Gere a resposta a partir dos trechos recuperados, em `src/answer.py`, e valide a
saída do modelo em `src/schema.py`.

- O modelo é chamado por `llm.complete(prompt, max_tokens=...)`.
- Escreva no prompt o id de cada trecho entre colchetes, como `[doc-1]`, e peça
  um JSON com os campos `{{answerField}}` (texto) e `{{citationsField}}` (lista
  de ids).
- Cada citação precisa ser o id de um trecho recuperado.
- A resposta da sua função tem `{{answerField}}`, `{{citationsField}}` e
  `refused` (`false`).

Arquivos permitidos: `src/answer.py`, `src/schema.py`, `tests/test_mine_*.py`

## Etapa 3: Recusa e nova tentativa

- Sem trecho acima do limiar, não chame o modelo. Devolva
  `{{answerField}}` = "{{refusalMessage}}", `{{citationsField}}` = `[]` e
  `refused` = `true`.
- Quando o modelo devolver um JSON inválido, tente de novo, com no máximo
  **{{maxAttempts}}** chamadas no total. Esgotadas as tentativas, recuse.

Arquivos permitidos: `src/answer.py`, `src/guard.py`, `tests/test_mine_*.py`

## Como rodar

```bash
docker build -f Dockerfile.app -t assistente .
docker run --rm -p 8000:8000 assistente
```

Sem a variável `LLM_URL`, o serviço usa um modelo falso local, sem custo.
