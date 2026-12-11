"""O ETL de um lote: lê os CSVs da pasta e grava no DuckDB. Muda nas 3 etapas."""

from pathlib import Path

import duckdb
from src.config import Config
from src.merge import merge_orders, replace_file_results
from src.models import Rejected
from src.parse import parse_order, read_lines
from src.quality import check


def run(con: duckdb.DuckDBPyConnection, input_dir: Path, config: Config) -> None:
    """Carrega no banco todos os `*.csv` de `input_dir`, em ordem de nome.

    As tabelas de `src/schema.sql` já existem, e o `src/cli.py` abre e fecha a transação.
    """
    for path in sorted(input_dir.glob("*.csv")):
        lines = read_lines(path, config)
        orders, rejected = [], []
        for line in lines:
            reason = check(line, config)
            if reason is None:
                orders.append(parse_order(line, config))
            else:
                rejected.append(Rejected(line=line, reason=reason))
        merge_orders(con, orders)
        replace_file_results(con, path.name, len(lines), rejected)
