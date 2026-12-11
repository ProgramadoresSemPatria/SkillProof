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
SOLUTION_DIR = TEMPLATE_DIR.parent / "_solutions" / "full-stack" / "src"
NODE = shutil.which("node")

STEPS = {
    1: {
        "test_creates_reservation",
        "test_lists_sorted_by_start",
        "test_rejects_missing_fields",
        "test_rejects_invalid_dates",
        "test_enforces_slot",
        "test_enforces_max_duration",
        "test_enforces_opening_hours",
        "test_unknown_room",
    },
    2: {
        "test_rejects_overlap",
        "test_all_overlap_shapes",
        "test_conflict_not_stored",
        "test_buffer_between_reservations",
        "test_other_room_free",
    },
    3: {
        "test_cancel_frees_slot",
        "test_cancel_unknown",
        "test_idempotent_replay",
        "test_idempotency_key_reused",
        "test_independent_keys",
    },
}
TOTALS = [len(STEPS[1]), len(STEPS[2]), len(STEPS[3])]

# Quem está na etapa 1 só pode editar validation.ts e reservations.ts: cria e lista, sem conflito.
STEP_1_RESERVATIONS = """
import { randomUUID } from 'node:crypto';
import { loadConfig } from './config.ts';
import { ApiError, NotImplementedError } from './errors.ts';
import { store } from './store.ts';
import type { Reservation } from './types.ts';
import { validateReservation } from './validation.ts';

export function createReservation(body: unknown): Reservation {
  const input = validateReservation(body, loadConfig());
  if (!store.rooms.has(input.roomId)) throw new ApiError(404, 'ROOM_NOT_FOUND');
  const reservation = { id: randomUUID(), ...input };
  store.reservations.set(reservation.id, reservation);
  return reservation;
}

export function listReservations(roomId?: string): Reservation[] {
  return [...store.reservations.values()]
    .filter((r) => roomId === undefined || r.roomId === roomId)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function cancelReservation(): void {
  throw new NotImplementedError();
}
"""

# Etapa 2: acrescenta o conflito; idempotency.ts ainda é o stub.
STEP_2_RESERVATIONS = STEP_1_RESERVATIONS.replace(
    "import { store } from './store.ts';",
    "import { store } from './store.ts';\nimport { findConflict } from './conflicts.ts';",
).replace(
    "  const reservation = { id: randomUUID(), ...input };",
    "  const conflict = findConflict(input, store.reservations.values(), loadConfig());\n"
    "  if (conflict) throw new ApiError(409, 'RESERVATION_CONFLICT', { conflictId: conflict.id });\n"
    "  const reservation = { id: randomUUID(), ...input };",
)

FIXED = {
    "reservations.ts": """
import type { Reservation } from './types.ts';

const fixed: Reservation = {
  id: 'r-1',
  roomId: 'sala-1',
  guest: 'Ana',
  start: new Date('2027-03-04T09:00:00Z'),
  end: new Date('2027-03-04T10:00:00Z'),
};

export function createReservation(): Reservation {
  return fixed;
}

export function listReservations(): Reservation[] {
  return [fixed];
}

export function cancelReservation(): void {}
"""
}


def free_port() -> int:
    with socket.socket() as server:
        server.bind(("127.0.0.1", 0))
        return server.getsockname()[1]


def solution(*names: str) -> dict[str, str]:
    return {name: (SOLUTION_DIR / name).read_text(encoding="utf-8") for name in names}


def grade(tmp_path: Path, overlay: dict[str, str], schedule: dict | None = None) -> dict:
    assert NODE, "os testes em unit/ precisam do Node no PATH"
    app_dir = tmp_path / "app"
    shutil.copytree(TEMPLATE_DIR / "src", app_dir / "src")
    shutil.copy(TEMPLATE_DIR / "package.json", app_dir / "package.json")
    for name, code in overlay.items():
        (app_dir / "src" / name).write_text(code, encoding="utf-8")
    config = json.loads((TEMPLATE_DIR / "skillproof.config.json").read_text(encoding="utf-8"))
    config["schedule"].update(schedule or {})
    config_path = app_dir / "skillproof.config.json"
    config_path.write_text(json.dumps(config), encoding="utf-8")

    port = free_port()
    app_url = f"http://127.0.0.1:{port}"
    results = tmp_path / "skillproof-results.json"
    app = subprocess.Popen(
        [NODE, "--experimental-strip-types", "--disable-warning=ExperimentalWarning", "src/server.ts"],
        cwd=app_dir,
        env={**os.environ, "PORT": str(port)},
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
REFERENCE = ("validation.ts", "reservations.ts", "conflicts.ts", "idempotency.ts")


def test_reference_solution_passes_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, solution(*REFERENCE))
    assert passed(results) == STEPS
    assert (results["seed"], results["runId"], results["sha"]) == ("local", "4242", "a" * 40)
    for step in results["steps"]:
        assert step["passed"] == step["total"] == len(STEPS[step["step"]])
        assert all(test["durationMs"] >= 0 for test in step["tests"])


@pytest.mark.parametrize(
    "schedule",
    [
        {"slotMinutes": 15, "maxDurationMinutes": 120, "openHour": 10, "closeHour": 17, "bufferMinutes": 0},
        {"slotMinutes": 30, "maxDurationMinutes": 240, "openHour": 6, "closeHour": 22, "bufferMinutes": 60},
        {"slotMinutes": 15, "maxDurationMinutes": 180, "openHour": 8, "closeHour": 20, "bufferMinutes": 30},
        {"slotMinutes": 30, "maxDurationMinutes": 120, "openHour": 9, "closeHour": 18, "bufferMinutes": 15},
    ],
    ids=["low", "high", "slot-15-buffer-30", "slot-30-buffer-15"],
)
def test_reference_solution_passes_at_the_variant_limits(tmp_path: Path, schedule: dict) -> None:
    assert passed(grade(tmp_path, solution(*REFERENCE), schedule)) == STEPS


def test_stubs_fail_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, {})
    assert passed(results) == NOTHING
    assert [step["total"] for step in results["steps"]] == TOTALS


def test_step_1_alone_passes_only_step_1(tmp_path: Path) -> None:
    overlay = {**solution("validation.ts"), "reservations.ts": STEP_1_RESERVATIONS}
    assert passed(grade(tmp_path, overlay)) == {**NOTHING, 1: STEPS[1]}


def test_step_2_passes_without_step_3(tmp_path: Path) -> None:
    overlay = {**solution("validation.ts", "conflicts.ts"), "reservations.ts": STEP_2_RESERVATIONS}
    assert passed(grade(tmp_path, overlay)) == {**NOTHING, 1: STEPS[1], 2: STEPS[2]}


def test_a_fixed_answer_fails_everything(tmp_path: Path) -> None:
    assert passed(grade(tmp_path, FIXED)) == NOTHING


def test_an_app_that_is_down_fails_everything(tmp_path: Path) -> None:
    results = grade(tmp_path, {"server.ts": "process.exit(1);\n"})
    assert passed(results) == NOTHING
    assert [step["total"] for step in results["steps"]] == TOTALS
