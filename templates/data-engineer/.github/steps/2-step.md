## Etapa 2: Qualidade dos dados

Implemente a validação em `src/quality.py` e use em `src/pipeline.py`. Uma linha
inválida não entra em `orders`: vai para `rejected_rows` com o nome do arquivo
(sem a pasta), o número da linha no arquivo (o cabeçalho é a linha 1), o texto
original da linha (sem o fim de linha) e o primeiro motivo, nesta ordem:

1. `MISSING_FIELD`: a linha não tem os 6 campos, ou um deles está vazio ou só
   com espaços.
2. `INVALID_DATE`: `order_date` não é uma data válida no formato da variante, ou
   `updated_at` não é ISO 8601.
3. `INVALID_AMOUNT`: `amount` não é um número maior que zero.
4. `UNKNOWN_STATUS`: o status, em minúsculas, não está em `statuses`.

Grave também o relatório de qualidade em `load_report`, uma linha por arquivo
lido: `rows_read` (linhas de dados), `rows_loaded` (linhas válidas) e
`rows_rejected`. Um arquivo só com linhas inválidas não é erro.

Arquivos permitidos: `src/quality.py`, `src/pipeline.py`, `tests/test_mine_*.py`
