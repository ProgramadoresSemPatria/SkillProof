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
