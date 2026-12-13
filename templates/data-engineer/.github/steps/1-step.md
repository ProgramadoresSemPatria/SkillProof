## Etapa 1: Carga tipada

Você tem 1 hora para fazer as 3 etapas, na ordem. Cada etapa só aceita mudanças
nos arquivos listados nela. Um envio que toque outro arquivo é recusado. Depois
de cada push, use "Enviar etapa N" na plataforma.

Os valores desta variante também estão em `skillproof.config.json`. Leia-os de
lá (`load_config()` em `src/config.py`), não os fixe no código: os testes geram
arquivos, pedidos e valores novos a cada execução.

A plataforma roda o seu ETL como linha de comando, uma vez por lote:

```bash
python -m src.cli --input <pasta com os CSVs> --db <arquivo .duckdb>
```

`src/cli.py` (protegido) cria as tabelas de `src/schema.sql`, abre uma transação
e chama `run()` de `src/pipeline.py`. Se `run()` lançar uma exceção, nada do lote
fica gravado. Os testes leem o banco depois, sem chamar o seu código.

### Os arquivos

- Todo `*.csv` da pasta é um arquivo de pedidos. Leia-os em ordem de nome.
- Primeira linha: o cabeçalho
  `order_id{{delimiter}}customer_id{{delimiter}}order_date{{delimiter}}amount{{delimiter}}status{{delimiter}}updated_at`.
- Separador de campos: `{{delimiter}}`. Sem aspas.
- `order_date` no formato **{{dateFormat}}**.
- `amount` com **`{{decimalSeparator}}`** como separador decimal, sem separador de milhar.
- `updated_at` em ISO 8601 UTC, como `2027-03-04T09:00:00Z`.
- Os status válidos estão em `statuses` no `skillproof.config.json`.
- Os campos podem ter espaços nas pontas, os status vêm em qualquer caixa e o fim
  de linha pode ser `\n` ou `\r\n`.

### O que fazer nesta etapa

Implemente a leitura em `src/parse.py` e a carga em `src/pipeline.py`. Cada linha
vira um registro em `orders`:

- Sem espaços nas pontas de nenhum campo.
- `order_date` como `DATE`, `amount` como `DECIMAL(12,2)` e `updated_at` como
  `TIMESTAMP` em UTC.
- `status` em minúsculas.
- Um arquivo só com o cabeçalho não carrega nada e não é erro.

Nesta etapa os arquivos só têm linhas válidas e cada `order_id` aparece uma vez.

Arquivos permitidos: `src/parse.py`, `src/pipeline.py`, `tests/test_mine_*.py`

### Como rodar

```bash
pip install -r requirements.txt pytest
python -m src.cli --input dados/ --db warehouse.duckdb   # Python 3.12 ou mais novo
python -m pytest tests                                    # seus testes em tests/test_mine_*.py

docker build -f Dockerfile.app -t etl .
docker run --rm -v "$PWD/dados:/input:ro" -v "$PWD/saida:/output" etl
```
