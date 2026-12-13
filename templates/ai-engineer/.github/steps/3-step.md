## Etapa 3: Recusa e nova tentativa

- Sem trecho acima do limiar, não chame o modelo. Devolva
  `{{answerField}}` = "{{refusalMessage}}", `{{citationsField}}` = `[]` e
  `refused` = `true`.
- Quando o modelo devolver um JSON inválido, tente de novo, com no máximo
  **{{maxAttempts}}** chamadas no total. Esgotadas as tentativas, recuse.

Arquivos permitidos: `src/answer.py`, `src/guard.py`, `tests/test_mine_*.py`
