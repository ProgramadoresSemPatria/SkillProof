"""Linha de comando que a plataforma roda (arquivo protegido). Não mude: implemente as etapas.

    python -m src.cli --input <pasta com os CSVs> --db <arquivo .duckdb>

Cada execução roda numa transação: se `run()` falhar, o banco volta a como estava.
Saída 0 quando tudo deu certo, 3 quando uma etapa não foi implementada e 1 em qualquer outro erro.
"""

import argparse
import sys
from pathlib import Path

import duckdb

from src.config import load_config
from src.pipeline import run

SCHEMA = Path(__file__).with_name("schema.sql")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m src.cli")
    parser.add_argument("--input", required=True, type=Path, help="pasta com os CSVs do lote")
    parser.add_argument("--db", required=True, type=Path, help="arquivo do DuckDB")
    args = parser.parse_args(argv)

    if not args.input.is_dir():
        print(f"pasta de entrada não encontrada: {args.input}", file=sys.stderr)
        return 1
    args.db.parent.mkdir(parents=True, exist_ok=True)

    con = duckdb.connect(str(args.db))
    try:
        con.execute(SCHEMA.read_text(encoding="utf-8"))
        con.begin()
        try:
            run(con, args.input, load_config())
        except BaseException:
            con.rollback()
            raise
        con.commit()
    except NotImplementedError as error:
        print(f"etapa não implementada: {error}", file=sys.stderr)
        return 3
    finally:
        con.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
