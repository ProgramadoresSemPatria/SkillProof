"""Roda o grader como o workflow: gera os lotes, roda o ETL de verdade e lê o banco.

Contra a referência, os stubs, as etapas parciais, uma resposta fixa e os limites das variantes.
"""

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

GRADER_DIR = Path(__file__).resolve().parents[1]
TEMPLATE_DIR = GRADER_DIR.parent
SOLUTION_DIR = TEMPLATE_DIR.parent / "_solutions" / "data-engineer" / "src"

STEPS = {
    1: {
        "test_loads_every_row",
        "test_reads_crlf_file",
        "test_parses_dates",
        "test_parses_amounts",
        "test_normalizes_text",
        "test_parses_updated_at",
    },
    2: {
        "test_loads_only_valid_rows",
        "test_rejects_missing_fields",
        "test_rejects_invalid_dates",
        "test_rejects_invalid_amounts",
        "test_rejects_unknown_status",
        "test_first_failing_rule_wins",
        "test_keeps_file_line_and_raw_text",
        "test_quality_report_per_file",
    },
    3: {
        "test_rerun_keeps_orders",
        "test_rerun_keeps_rejected_rows",
        "test_rerun_keeps_one_report_row_per_file",
        "test_newer_update_wins",
        "test_older_update_ignored",
        "test_latest_duplicate_in_batch_wins",
        "test_replaying_an_old_batch_keeps_newer_data",
    },
}
TOTALS = [len(STEPS[1]), len(STEPS[2]), len(STEPS[3])]
NOTHING = {1: set(), 2: set(), 3: set()}
REFERENCE = ("parse.py", "quality.py", "merge.py", "pipeline.py")

# Quem está na etapa 1 só pode editar parse.py e pipeline.py: lê e insere, sem recusar nada.
STEP_1_PIPELINE = """
from src.parse import parse_order, read_lines


def run(con, input_dir, config):
    for path in sorted(input_dir.glob("*.csv")):
        for line in read_lines(path, config):
            o = parse_order(line, config)
            con.execute(
                "INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?)",
                [o.order_id, o.customer_id, o.order_date, o.amount, o.status, o.updated_at],
            )
"""

# Etapa 2: recusa e relatório; merge.py ainda é o stub, então um INSERT simples.
STEP_2_PIPELINE = """
from src.parse import parse_order, read_lines
from src.quality import check


def run(con, input_dir, config):
    for path in sorted(input_dir.glob("*.csv")):
        lines = read_lines(path, config)
        bad = 0
        for line in lines:
            reason = check(line, config)
            if reason is None:
                o = parse_order(line, config)
                con.execute(
                    "INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?)",
                    [o.order_id, o.customer_id, o.order_date, o.amount, o.status, o.updated_at],
                )
            else:
                bad += 1
                con.execute(
                    "INSERT INTO rejected_rows VALUES (?, ?, ?, ?)",
                    [line.source_file, line.line_number, reason, line.raw],
                )
        con.execute(
            "INSERT INTO load_report VALUES (?, ?, ?, ?)", [path.name, len(lines), len(lines) - bad, bad]
        )
"""

# Reprocessar apagando tudo antes: passa no lote repetido, mas desfaz o lote 2 ao repetir o lote 1.
TRUNCATE_PIPELINE = STEP_2_PIPELINE.replace(
    "    for path in sorted",
    "    for table in ('orders', 'rejected_rows', 'load_report'):\n"
    "        con.execute(f'DELETE FROM {table}')\n"
    "    for path in sorted",
)

FIXED = {
    "pipeline.py": """
import datetime
from decimal import Decimal


def run(con, input_dir, config):
    con.execute(
        "INSERT OR REPLACE INTO orders VALUES (?, ?, ?, ?, ?, ?)",
        ["p-1", "c-1", datetime.date(2027, 3, 4), Decimal("10.00"), config.statuses[0],
         datetime.datetime(2027, 3, 4, 9)],
    )
"""
}


def solution(*names: str) -> dict[str, str]:
    return {name: (SOLUTION_DIR / name).read_text(encoding="utf-8") for name in names}


def grade(tmp_path: Path, overlay: dict[str, str], variant: dict | None = None, run_etl: bool = True) -> dict:
    app_dir = tmp_path / "app"
    shutil.copytree(TEMPLATE_DIR / "src", app_dir / "src")
    for name, code in overlay.items():
        (app_dir / "src" / name).write_text(code, encoding="utf-8")
    config = json.loads((TEMPLATE_DIR / "skillproof.config.json").read_text(encoding="utf-8"))
    config.update(variant or {})
    config_path = app_dir / "skillproof.config.json"
    config_path.write_text(json.dumps(config), encoding="utf-8")

    work, results = tmp_path / "work", tmp_path / "skillproof-results.json"
    env = {
        **os.environ,
        "SKILLPROOF_CONFIG": str(config_path),
        "GITHUB_RUN_ID": "4242",
        "GITHUB_SHA": "a" * 40,
    }
    subprocess.run([sys.executable, "prepare.py", str(work)], cwd=GRADER_DIR, env=env, check=True)

    # O mesmo laço do grade.yml, com o processo no lugar do container.
    for line in (work / "plan.txt").read_text(encoding="utf-8").splitlines() if run_etl else []:
        scenario, number, batch = line.split()
        etl = subprocess.run(
            [
                sys.executable,
                "-m",
                "src.cli",
                "--input",
                str(work / scenario / batch),
                "--db",
                str(work / scenario / "db" / "warehouse.duckdb"),
            ],
            cwd=app_dir,
            capture_output=True,
            timeout=120,
        )
        (work / scenario / f"run-{number}.exit").write_text(str(etl.returncode), encoding="utf-8")

    subprocess.run(
        [sys.executable, "-m", "pytest", "tests", "-q", "-p", "no:cacheprovider"],
        cwd=GRADER_DIR,
        env={**env, "WORK_DIR": str(work), "RESULTS_PATH": str(results)},
        capture_output=True,
        timeout=300,
    )
    return json.loads(results.read_text(encoding="utf-8"))


def passed(results: dict) -> dict[int, set[str]]:
    return {s["step"]: {t["name"] for t in s["tests"] if t["passed"]} for s in results["steps"]}


def test_reference_solution_passes_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, solution(*REFERENCE))
    assert passed(results) == STEPS
    assert (results["seed"], results["runId"], results["sha"]) == ("local", "4242", "a" * 40)
    for step in results["steps"]:
        assert step["passed"] == step["total"] == len(STEPS[step["step"]])
        assert all(test["durationMs"] >= 0 for test in step["tests"])


@pytest.mark.parametrize(
    "variant",
    [
        {
            "csv": {"delimiter": ",", "decimalSeparator": ".", "dateFormat": "YYYY-MM-DD"},
            "statuses": ["novo", "pago", "enviado"],
        },
        {
            "csv": {"delimiter": "|", "decimalSeparator": ",", "dateFormat": "MM/DD/YYYY"},
            "statuses": ["open", "closed", "void", "late", "held", "lost"],
        },
        {
            "csv": {"delimiter": ";", "decimalSeparator": ".", "dateFormat": "DD.MM.YYYY"},
            "statuses": ["aberto", "faturado", "cancelado", "devolvido"],
        },
    ],
    ids=["comma-iso", "pipe-us", "semicolon-dotted"],
)
def test_reference_solution_passes_in_other_variants(tmp_path: Path, variant: dict) -> None:
    assert passed(grade(tmp_path, solution(*REFERENCE), variant)) == STEPS


def test_stubs_fail_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, {})
    assert passed(results) == NOTHING
    assert [step["total"] for step in results["steps"]] == TOTALS


def test_step_1_alone_passes_only_step_1(tmp_path: Path) -> None:
    overlay = {**solution("parse.py"), "pipeline.py": STEP_1_PIPELINE}
    assert passed(grade(tmp_path, overlay)) == {**NOTHING, 1: STEPS[1]}


def test_step_2_passes_without_step_3(tmp_path: Path) -> None:
    overlay = {**solution("parse.py", "quality.py"), "pipeline.py": STEP_2_PIPELINE}
    assert passed(grade(tmp_path, overlay)) == {**NOTHING, 1: STEPS[1], 2: STEPS[2]}


def test_deleting_everything_before_each_run_fails_the_updates(tmp_path: Path) -> None:
    overlay = {**solution("parse.py", "quality.py"), "pipeline.py": TRUNCATE_PIPELINE}
    step_3 = passed(grade(tmp_path, overlay))[3]
    assert step_3 == {
        "test_rerun_keeps_orders",
        "test_rerun_keeps_rejected_rows",
        "test_rerun_keeps_one_report_row_per_file",
    }


def test_a_fixed_answer_fails_everything(tmp_path: Path) -> None:
    assert passed(grade(tmp_path, FIXED)) == NOTHING


def test_an_etl_that_did_not_run_fails_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, solution(*REFERENCE), run_etl=False)
    assert passed(results) == NOTHING
    assert [step["total"] for step in results["steps"]] == TOTALS
