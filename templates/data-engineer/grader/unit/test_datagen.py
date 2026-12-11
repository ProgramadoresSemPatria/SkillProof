import csv
import os
import subprocess
import sys
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

import pytest

from datagen import DATE_PATTERNS, Format, Scenario, expected_orders, generate

GRADER_DIR = Path(__file__).resolve().parents[1]
RUN_IDS = [str(17_000_000_000 + number) for number in range(200)]
FORMATS = [
    Format(";", ",", "DD/MM/YYYY", ("pending", "paid", "shipped", "cancelled")),
    Format(",", ".", "YYYY-MM-DD", ("novo", "pago", "enviado")),
    Format("|", ",", "MM/DD/YYYY", ("open", "closed", "void", "late", "held", "lost")),
    Format(";", ".", "DD.MM.YYYY", ("aberto", "faturado", "cancelado", "devolvido")),
]
FMT = FORMATS[0]


def test_same_seed_and_run_id_give_the_same_data() -> None:
    assert generate("seed-1", "100", FMT) == generate("seed-1", "100", FMT)


def test_same_data_in_another_process() -> None:
    args = (FMT.delimiter, FMT.decimal, FMT.date_format, FMT.statuses)
    code = f"from datagen import Format, generate; print(generate('seed-1', '100', Format(*{args!r})))"
    outputs = {
        subprocess.run(
            [sys.executable, "-c", code],
            cwd=GRADER_DIR,
            env={**os.environ, "PYTHONHASHSEED": hash_seed},
            capture_output=True,
            check=True,
            text=True,
        ).stdout
        for hash_seed in ("1", "2")
    }
    assert outputs == {f"{generate('seed-1', '100', FMT)}\n"}


def _ids(scenario: Scenario) -> set[str]:
    return set(expected_orders(scenario))


def _files(scenario: Scenario) -> set[str]:
    return {f.name for files in scenario.batches.values() for f in files}


def test_another_run_id_changes_ids_and_files() -> None:
    first, second = generate("seed-1", "100", FMT), generate("seed-1", "101", FMT)
    for name, scenario in first.scenarios.items():
        assert _ids(scenario).isdisjoint(_ids(second.scenarios[name]))
        assert _files(scenario).isdisjoint(_files(second.scenarios[name]))


def test_another_seed_changes_the_data() -> None:
    assert generate("seed-1", "100", FMT) != generate("seed-2", "100", FMT)


def _parse(fields: list[str], fmt: Format) -> str | None:
    """Uma leitura independente das regras do STEPS.md: o motivo da recusa, ou None."""
    fields = [f.strip() for f in fields]
    if len(fields) != 6 or not all(fields):
        return "MISSING_FIELD"
    try:
        datetime.strptime(fields[2], DATE_PATTERNS[fmt.date_format])
        datetime.fromisoformat(fields[5].replace("Z", "+00:00"))
    except ValueError:
        return "INVALID_DATE"
    try:
        if not Decimal(fields[3].replace(fmt.decimal, ".")) > 0:
            return "INVALID_AMOUNT"
    except InvalidOperation:
        return "INVALID_AMOUNT"
    if fields[4].lower() not in fmt.statuses:
        return "UNKNOWN_STATUS"
    return None


@pytest.mark.parametrize("fmt", FORMATS, ids=lambda f: f.date_format)
def test_every_row_is_what_it_claims_in_every_format(fmt: Format) -> None:
    # Cada linha válida tem 6 campos que leem o pedido gerado; cada inválida, o motivo gerado.
    for run_id in RUN_IDS:
        for scenario in generate("seed-1", run_id, fmt).scenarios.values():
            for files in scenario.batches.values():
                for csv_file in files:
                    assert csv_file.header == fmt.delimiter.join(
                        ("order_id", "customer_id", "order_date", "amount", "status", "updated_at")
                    )
                    for row in csv_file.rows:
                        fields = next(csv.reader([row.text], delimiter=fmt.delimiter))
                        assert _parse(fields, fmt) == row.reason, (fmt, row)
                        if row.order is not None:
                            values = [f.strip() for f in fields]
                            assert values[0] == row.order.order_id
                            assert values[1] == row.order.customer_id
                            assert Decimal(values[3].replace(fmt.decimal, ".")) == row.order.amount
                            assert values[4].lower() == row.order.status


def test_steps_1_and_2_never_repeat_an_order() -> None:
    # Quem está na etapa 1 ou 2 ainda não trata o mesmo pedido duas vezes.
    for run_id in RUN_IDS:
        dataset = generate("seed-1", run_id, FMT)
        for name in ("step1", "step2"):
            ids = [
                r.order.order_id for f in dataset.scenarios[name].batches["lote-1"] for r in f.rows if r.order
            ]
            assert len(ids) == len(set(ids))
        step1 = dataset.scenarios["step1"]
        assert all(row.reason is None for f in step1.batches["lote-1"] for row in f.rows)


def test_updates_scenario_has_every_case_with_distinct_timestamps() -> None:
    for run_id in RUN_IDS:
        scenario = generate("seed-1", run_id, FMT).scenarios["step3-updates"]
        assert all(len(scenario.groups[g]) >= 2 for g in ("newer", "stale", "duplicates", "new", "unchanged"))
        versions: dict[str, list[datetime]] = {}
        for files in scenario.batches.values():
            for csv_file in files:
                for row in csv_file.rows:
                    versions.setdefault(row.order.order_id, []).append(row.order.updated_at)
        for times in versions.values():
            assert len(set(times)) == len(times)
        # Num lote, a versão mais nova do pedido repetido vem antes: "a última linha ganha" erra.
        lote2 = [r.order for f in scenario.batches["lote-2"] for r in f.rows]
        for order_id in scenario.groups["duplicates"]:
            times = [o.updated_at for o in lote2 if o.order_id == order_id]
            assert times[0] > times[-1]


def test_file_names_sort_in_batch_order() -> None:
    for run_id in RUN_IDS[:20]:
        for scenario in generate("seed-1", run_id, FMT).scenarios.values():
            for files in scenario.batches.values():
                names = [f.name for f in files]
                assert names == sorted(names)
                assert all(name.isascii() and "/" not in name for name in names)
