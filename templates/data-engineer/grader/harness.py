"""O que o grader usa para testar: a variante, os lotes gerados e o banco que o ETL gravou.

Nada do repositório do candidato é importado aqui. O banco é lido de uma cópia, sem acesso a
arquivos nem a extensões: o que está nele é dado, nunca código que o grader execute.
"""

import json
import os
import shutil
import tempfile
from dataclasses import dataclass
from pathlib import Path

import duckdb

from datagen import Format, Order, Scenario

MAX_DB_BYTES = 256 * 1024 * 1024
DB_NAME = "warehouse.duckdb"


@dataclass(frozen=True)
class Config:
    seed: str
    format: Format


def load_config() -> Config:
    default = Path(__file__).resolve().parents[1] / "skillproof.config.json"
    path = Path(os.environ.get("SKILLPROOF_CONFIG", default))
    data = json.loads(path.read_text(encoding="utf-8"))
    csv = data["csv"]
    return Config(
        seed=data["seed"],
        format=Format(
            delimiter=csv["delimiter"],
            decimal=csv["decimalSeparator"],
            date_format=csv["dateFormat"],
            statuses=tuple(data["statuses"]),
        ),
    )


@dataclass(frozen=True)
class Warehouse:
    orders: dict[str, Order]
    rejected: dict[tuple[str, int], tuple[str, str]]  # (arquivo, linha) → (motivo, texto)
    report: dict[str, tuple[int, int, int]]  # arquivo → (lidas, carregadas, recusadas)


def _check_runs(folder: Path, scenario: Scenario) -> None:
    for number, batch in enumerate(scenario.runs, start=1):
        exit_file = folder / f"run-{number}.exit"
        assert exit_file.is_file(), f"a execução {number} ({batch}) do ETL não rodou"
        code = exit_file.read_text(encoding="utf-8").strip()
        hint = " (etapa não implementada)" if code == "3" else ""
        assert code == "0", f"o ETL saiu com código {code}{hint} na execução {number} ({batch})"


def _copy_db(folder: Path, target: Path) -> Path:
    source = folder / DB_NAME
    assert source.is_file() and not source.is_symlink(), f"o ETL não gravou {DB_NAME}"
    copy = target / DB_NAME
    for name in (DB_NAME, f"{DB_NAME}.wal"):
        path = folder / name
        if path.is_file() and not path.is_symlink():
            assert path.stat().st_size <= MAX_DB_BYTES, f"{name} passou de {MAX_DB_BYTES} bytes"
            shutil.copyfile(path, target / name)
    return copy


def open_warehouse(work: Path, scenario: Scenario) -> Warehouse:
    """O conteúdo das tabelas depois de todas as execuções do cenário, que precisam ter saído com 0."""
    folder = work / scenario.name
    _check_runs(folder, scenario)
    with tempfile.TemporaryDirectory() as tmp:
        path = _copy_db(folder / "db", Path(tmp))
        con = duckdb.connect(
            str(path),
            config={
                "enable_external_access": False,
                "autoinstall_known_extensions": False,
                "autoload_known_extensions": False,
            },
        )
        try:
            orders = con.execute(
                "SELECT order_id, customer_id, order_date, amount, status, updated_at FROM orders"
            ).fetchall()
            rejected = con.execute(
                "SELECT source_file, line_number, reason, raw FROM rejected_rows"
            ).fetchall()
            report = con.execute(
                "SELECT source_file, rows_read, rows_loaded, rows_rejected FROM load_report"
            ).fetchall()
        finally:
            con.close()
    by_id = {row[0]: Order(*row) for row in orders}
    assert len(by_id) == len(orders), "orders tem order_id repetido"
    return Warehouse(
        orders=by_id,
        rejected={(f, n): (reason, raw) for f, n, reason, raw in rejected},
        report={f: (read, loaded, bad) for f, read, loaded, bad in report},
    )
