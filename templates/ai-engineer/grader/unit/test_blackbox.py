"""Roda o grader contra o app de verdade: referência, stubs, etapas parciais e resposta fixa."""

import json
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import pytest

GRADER_DIR = Path(__file__).resolve().parents[1]
TEMPLATE_DIR = GRADER_DIR.parent
SOLUTION_DIR = TEMPLATE_DIR.parent / "_solutions" / "ai-engineer" / "src"

# Os nomes dos exemplos do contrato (backend/contracts/api.openapi.yaml).
STEPS = {
    1: {
        "test_retrieves_top_k",
        "test_filters_by_threshold",
        "test_empty_index",
        "test_seed_documents",
        "test_ranking_order",
        "test_chunk_ids",
    },
    2: {
        "test_cites_existing_chunk",
        "test_schema_valid",
        "test_answer_language",
        "test_no_uncited_claims",
        "test_multi_chunk_citation",
        "test_seed_fields",
        "test_max_tokens",
    },
    3: {
        "test_refuses_below_threshold",
        "test_retries_invalid_json",
        "test_retry_limit",
        "test_refusal_message",
        "test_seed_refusal_cases",
    },
}

# Quem está na etapa 2 não pode editar src/guard.py, então responde sem recusa.
STEP_2_ANSWER = """
from src.config import load_config
from src.llm import LLMClient
from src.models import Chunk
from src.schema import parse_output


def answer(question: str, chunks: list[Chunk], llm: LLMClient) -> dict[str, object]:
    config = load_config()
    context = "\\n".join(f"[{chunk.id}] {chunk.text}" for chunk in chunks)
    prompt = f"{config.answer_field} {config.citations_field}\\n{context}\\n{question}"
    return parse_output(llm.complete(prompt, max_tokens=config.max_output_tokens), chunks)
"""

FIXED = {
    "index.py": """
class VectorIndex:
    def add(self, documents):
        pass

    def search(self, vector, k):
        return []
""",
    "retriever.py": """
from src.models import Chunk


def retrieve(query, index):
    return [Chunk(id="doc-1", text="Reembolso em 30 dias.", score=0.9)]
""",
    "answer.py": """
from src.config import load_config


def answer(question, chunks, llm):
    config = load_config()
    return {
        config.answer_field: "Em até 30 dias.",
        config.citations_field: ["doc-1"],
        "refused": False,
    }
""",
}


def free_port() -> int:
    with socket.socket() as server:
        server.bind(("127.0.0.1", 0))
        return server.getsockname()[1]


def solution(*names: str) -> dict[str, str]:
    return {name: (SOLUTION_DIR / name).read_text(encoding="utf-8") for name in names}


def grade(tmp_path: Path, overlay: dict[str, str], config: dict | None = None) -> dict:
    app_dir = tmp_path / "app"
    shutil.copytree(TEMPLATE_DIR / "src", app_dir / "src")
    for name, code in overlay.items():
        (app_dir / "src" / name).write_text(code, encoding="utf-8")
    base = json.loads((TEMPLATE_DIR / "skillproof.config.json").read_text(encoding="utf-8"))
    for section, values in (config or {}).items():
        base[section].update(values)
    config_path = app_dir / "skillproof.config.json"
    config_path.write_text(json.dumps(base), encoding="utf-8")

    app_port, llm_port = free_port(), free_port()
    app_url = f"http://127.0.0.1:{app_port}"
    results = tmp_path / "skillproof-results.json"
    app = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "src.app:app", "--port", str(app_port)],
        cwd=app_dir,
        env={**os.environ, "LLM_URL": f"http://127.0.0.1:{llm_port}"},
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(100):
            if app.poll() is not None:
                break
            try:
                urllib.request.urlopen(f"{app_url}/health", timeout=1)
                break
            except OSError:
                time.sleep(0.1)
        subprocess.run(
            [sys.executable, "-m", "pytest", "tests", "-q", "-p", "no:cacheprovider"],
            cwd=GRADER_DIR,
            env={
                **os.environ,
                "APP_URL": app_url,
                "GRADER_LLM_HOST": "127.0.0.1",
                "GRADER_LLM_PORT": str(llm_port),
                "SKILLPROOF_CONFIG": str(config_path),
                "RESULTS_PATH": str(results),
                "APP_WAIT_SECONDS": "5",
                "GITHUB_RUN_ID": "4242",
                "GITHUB_SHA": "a" * 40,
            },
            capture_output=True,
            timeout=300,
        )
    finally:
        app.kill()
        app.wait()
    return json.loads(results.read_text(encoding="utf-8"))


def passed(results: dict) -> dict[int, set[str]]:
    return {s["step"]: {t["name"] for t in s["tests"] if t["passed"]} for s in results["steps"]}


NOTHING = {1: set(), 2: set(), 3: set()}
REFERENCE = ("index.py", "retriever.py", "answer.py", "schema.py", "guard.py")


def test_reference_solution_passes_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, solution(*REFERENCE))
    assert passed(results) == STEPS
    assert (results["seed"], results["runId"], results["sha"]) == ("local", "4242", "a" * 40)
    for step in results["steps"]:
        assert step["passed"] == step["total"] == len(STEPS[step["step"]])
        assert all(test["durationMs"] >= 0 for test in step["tests"])


@pytest.mark.parametrize(
    "config",
    [
        {
            "retrieval": {"topK": 3, "minScore": 0.15},
            "output": {"answerField": "resposta", "citationsField": "fontes"},
            "generation": {"maxAttempts": 2, "maxOutputTokens": 300, "refusalMessage": "Não sei."},
        },
        {"retrieval": {"topK": 6, "minScore": 0.3}, "generation": {"maxAttempts": 5}},
    ],
    ids=["low", "high"],
)
def test_reference_solution_passes_at_the_variant_limits(tmp_path: Path, config: dict) -> None:
    assert passed(grade(tmp_path, solution(*REFERENCE), config)) == STEPS


def test_stubs_fail_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, {})
    assert passed(results) == NOTHING
    assert [step["total"] for step in results["steps"]] == [6, 7, 5]


def test_step_1_alone_passes_only_step_1(tmp_path: Path) -> None:
    results = grade(tmp_path, solution("index.py", "retriever.py"))
    assert passed(results) == {**NOTHING, 1: STEPS[1]}


def test_step_2_passes_without_step_3(tmp_path: Path) -> None:
    overlay = {**solution("index.py", "retriever.py", "schema.py"), "answer.py": STEP_2_ANSWER}
    results = grade(tmp_path, overlay)
    assert passed(results) == {**NOTHING, 1: STEPS[1], 2: STEPS[2]}


def test_a_fixed_answer_fails_everything(tmp_path: Path) -> None:
    assert passed(grade(tmp_path, FIXED)) == NOTHING


def test_an_app_that_is_down_fails_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, {"app.py": "raise SystemExit(1)\n"})
    assert passed(results) == NOTHING
    assert [step["total"] for step in results["steps"]] == [6, 7, 5]
