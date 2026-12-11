"""Fixtures dos testes caixa-preta e a gravação do `skillproof-results.json`."""

import json
import os
import time
from collections.abc import Iterator
from pathlib import Path

import pytest

from datagen import Dataset, generate
from harness import App, Config, FakeLLM, load_config

RUN_ID = os.environ.get("GITHUB_RUN_ID", "local")
TESTS_DIR = Path(__file__).resolve().parent
_results: dict[str, dict] = {}


@pytest.fixture(scope="session")
def config() -> Config:
    return load_config()


@pytest.fixture(scope="session")
def app() -> App:
    app = App(os.environ.get("APP_URL", "http://127.0.0.1:8000"))
    deadline = time.monotonic() + float(os.environ.get("APP_WAIT_SECONDS", "60"))
    while app.request("/health").status != 200:
        if time.monotonic() > deadline:
            pytest.fail("o app não respondeu em GET /health")
        time.sleep(0.5)
    return app


@pytest.fixture(scope="session")
def _llm_server() -> Iterator[FakeLLM]:
    server = FakeLLM(
        os.environ.get("GRADER_LLM_HOST", "0.0.0.0"),
        int(os.environ.get("GRADER_LLM_PORT", "9000")),
    )
    yield server
    server.close()


@pytest.fixture
def llm(_llm_server: FakeLLM) -> FakeLLM:
    _llm_server.script("")
    return _llm_server


@pytest.fixture(scope="session")
def dataset(config: Config) -> Dataset:
    return generate(config.seed, RUN_ID)


@pytest.fixture(scope="session")
def other_dataset(config: Config) -> Dataset:
    """Um segundo corpus, para o que precisa valer com outros documentos."""
    return generate(config.seed, f"{RUN_ID}/2")


def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
    # Registrado como reprovado na coleta: um teste que não chegar a rodar não some do resultado.
    # O gancho recebe todos os testes da sessão, inclusive os de unit/ se rodarem juntos.
    for item in items:
        if TESTS_DIR not in item.path.parents:
            continue
        step = int(item.path.parent.name.removeprefix("step"))
        _results[item.nodeid] = {"step": step, "name": item.name, "passed": False, "seconds": 0.0}


def pytest_runtest_logreport(report: pytest.TestReport) -> None:
    entry = _results.get(report.nodeid)
    if entry is None:
        return
    entry["seconds"] += report.duration
    if report.when == "call":
        entry["passed"] = report.passed
    elif report.failed:
        entry["passed"] = False


def pytest_sessionfinish() -> None:
    if not _results:
        return
    steps = []
    for number in sorted({entry["step"] for entry in _results.values()}):
        tests = [
            {
                "name": entry["name"],
                "passed": entry["passed"],
                "durationMs": round(entry["seconds"] * 1000),
            }
            for entry in _results.values()
            if entry["step"] == number
        ]
        passed = sum(test["passed"] for test in tests)
        steps.append({"step": number, "passed": passed, "total": len(tests), "tests": tests})
    output = {
        "seed": load_config().seed,
        "runId": RUN_ID,
        "sha": os.environ.get("GITHUB_SHA", "local"),
        "steps": steps,
    }
    path = Path(os.environ.get("RESULTS_PATH", "skillproof-results.json"))
    path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
