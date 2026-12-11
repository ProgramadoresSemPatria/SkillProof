"""Etapa 2: conflito de horário.

Quem está na etapa 2 ainda não implementou cancelamento nem idempotência, então nada aqui
usa DELETE nem Idempotency-Key.
"""

import pytest

from datagen import Dataset
from harness import App, Config, at, error


@pytest.fixture
def booked(app: App, config: Config, dataset: Dataset) -> dict:
    """Uma reserva de 2 slots na primeira sala, 2 h depois da abertura."""
    start = config.open_hour * 60 + 120
    return {
        "data": app.created(
            dataset.rooms[0].id,
            dataset.guests[0],
            at(dataset.day, start),
            at(dataset.day, start + 2 * config.slot),
        ),
        "start": start,
        "end": start + 2 * config.slot,
    }


def test_rejects_overlap(app: App, dataset: Dataset, booked: dict) -> None:
    same = app.create(
        dataset.rooms[0].id,
        dataset.guests[1],
        at(dataset.day, booked["start"]),
        at(dataset.day, booked["end"]),
    )
    error(same, 409, "RESERVATION_CONFLICT", conflictId=booked["data"]["id"])


def test_all_overlap_shapes(app: App, config: Config, dataset: Dataset, booked: dict) -> None:
    start, end, slot = booked["start"], booked["end"], config.slot
    shapes = {
        "começa antes": (start - slot, start + slot),
        "termina depois": (end - slot, end + slot),
        "contém": (start - slot, end + slot),
        "está dentro": (start, start + slot),
    }
    for name, (begin, finish) in shapes.items():
        response = app.create(
            dataset.rooms[0].id, dataset.guests[1], at(dataset.day, begin), at(dataset.day, finish)
        )
        assert response.status == 409, f"{name}: {response.status} {response.data}"
        error(response, 409, "RESERVATION_CONFLICT", conflictId=booked["data"]["id"])


def test_conflict_not_stored(app: App, config: Config, dataset: Dataset, booked: dict) -> None:
    response = app.create(
        dataset.rooms[0].id,
        dataset.guests[1],
        at(dataset.day, booked["start"] + config.slot),
        at(dataset.day, booked["end"] + config.slot),
    )
    error(response, 409, "RESERVATION_CONFLICT", conflictId=booked["data"]["id"])
    assert [r["id"] for r in app.reservations(dataset.rooms[0].id)] == [booked["data"]["id"]]
    assert [r["id"] for r in app.reservations()] == [booked["data"]["id"]]


def test_buffer_between_reservations(app: App, config: Config, dataset: Dataset, booked: dict) -> None:
    room, guest = dataset.rooms[0].id, dataset.guests[1]
    start, end, gap, slot = booked["start"], booked["end"], config.gap, config.slot

    # Um slot a menos que o intervalo exigido ainda conflita (com buffer 0, é sobreposição).
    tight = app.create(room, guest, at(dataset.day, end + gap - slot), at(dataset.day, end + gap))
    error(tight, 409, "RESERVATION_CONFLICT", conflictId=booked["data"]["id"])
    tight_before = app.create(
        room, guest, at(dataset.day, start - gap - slot), at(dataset.day, start - gap + slot)
    )
    error(tight_before, 409, "RESERVATION_CONFLICT", conflictId=booked["data"]["id"])

    after = app.created(room, guest, at(dataset.day, end + gap), at(dataset.day, end + gap + slot))
    before = app.created(
        room, dataset.guests[2], at(dataset.day, start - gap - slot), at(dataset.day, start - gap)
    )
    assert [r["id"] for r in app.reservations(room)] == [before["id"], booked["data"]["id"], after["id"]]


def test_other_room_free(app: App, dataset: Dataset, booked: dict) -> None:
    start, end = at(dataset.day, booked["start"]), at(dataset.day, booked["end"])
    other = app.created(dataset.rooms[1].id, dataset.guests[1], start, end)
    assert other["roomId"] == dataset.rooms[1].id
    # A mesma sala continua ocupada.
    again = app.create(dataset.rooms[0].id, dataset.guests[2], start, end)
    error(again, 409, "RESERVATION_CONFLICT", conflictId=booked["data"]["id"])
