import os
import subprocess
import sys
from datetime import date
from pathlib import Path

from datagen import GUESTS, ROOMS, generate

GRADER_DIR = Path(__file__).resolve().parents[1]
RUN_IDS = [str(17_000_000_000 + number) for number in range(500)]


def test_same_seed_and_run_id_give_the_same_data() -> None:
    assert generate("seed-1", "100") == generate("seed-1", "100")


def test_same_data_in_another_process() -> None:
    code = "from datagen import generate; print(generate('seed-1', '100'))"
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
    assert outputs == {f"{generate('seed-1', '100')}\n"}


def test_another_run_id_changes_rooms_guests_and_day() -> None:
    first, second = generate("seed-1", "100"), generate("seed-1", "101")
    assert {r.id for r in first.rooms}.isdisjoint({r.id for r in second.rooms})
    assert first.guests != second.guests
    assert first.day != second.day


def test_another_seed_changes_the_data() -> None:
    assert generate("seed-1", "100") != generate("seed-2", "100")


def test_every_run_has_distinct_rooms_and_guests_on_a_future_day() -> None:
    for run_id in RUN_IDS:
        dataset = generate("seed-1", run_id)
        assert len({r.id for r in dataset.rooms}) == len(dataset.rooms) == ROOMS
        assert len(set(dataset.guests)) == len(dataset.guests) == GUESTS
        assert dataset.day >= date(2027, 1, 1)
        assert all(room.id.isascii() and "/" not in room.id and "?" not in room.id for room in dataset.rooms)


def test_the_second_dataset_of_a_run_has_other_rooms() -> None:
    # Os testes usam generate(seed, run) e generate(seed, f"{run}/2"): uma sala do primeiro
    # não pode existir no segundo, ou "sala de outro reset" passaria a existir.
    for run_id in RUN_IDS:
        first, second = generate("seed-1", run_id), generate("seed-1", f"{run_id}/2")
        assert {r.id for r in first.rooms}.isdisjoint({r.id for r in second.rooms})
