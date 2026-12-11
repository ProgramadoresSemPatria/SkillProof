"""O ETL de um lote: lê os CSVs da pasta e grava no DuckDB. Muda nas 3 etapas."""

from pathlib import Path

import duckdb

from src.config import Config


def run(con: duckdb.DuckDBPyConnection, input_dir: Path, config: Config) -> None:
    """Carrega no banco todos os `*.csv` de `input_dir`, em ordem de nome.

    As tabelas de `src/schema.sql` já existem, e o `src/cli.py` abre e fecha a transação.
    """
    raise NotImplementedError("etapa 1")
