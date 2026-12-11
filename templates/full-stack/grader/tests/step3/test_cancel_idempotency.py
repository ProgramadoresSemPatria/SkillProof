"""Etapa 3: cancelamento e idempotência."""

from uuid import uuid4

from datagen import Dataset
from harness import App, Config, at, error


def slot_at(config: Config, dataset: Dataset, offset_minutes: int) -> tuple[str, str]:
    start = config.open_hour * 60 + offset_minutes
    return at(dataset.day, start), at(dataset.day, start + config.slot)


def test_cancel_frees_slot(app: App, config: Config, dataset: Dataset) -> None:
    room = dataset.rooms[0].id
    start, end = slot_at(config, dataset, 120)
    first = app.created(room, dataset.guests[0], start, end)

    response = app.cancel(first["id"])
    assert response.status == 204, f"DELETE respondeu {response.status}: {response.data}"
    assert app.reservations(room) == []

    second = app.created(room, dataset.guests[1], start, end)
    assert second["id"] != first["id"]
    assert [r["id"] for r in app.reservations(room)] == [second["id"]]


def test_cancel_unknown(app: App, config: Config, dataset: Dataset) -> None:
    error(app.cancel(f"nao-existe-{uuid4().hex[:8]}"), 404, "NOT_FOUND")

    start, end = slot_at(config, dataset, 120)
    kept = app.created(dataset.rooms[1].id, dataset.guests[1], start, end)
    gone = app.created(dataset.rooms[0].id, dataset.guests[0], start, end)
    assert app.cancel(gone["id"]).status == 204
    error(app.cancel(gone["id"]), 404, "NOT_FOUND")
    assert [r["id"] for r in app.reservations()] == [kept["id"]]


def test_idempotent_replay(app: App, config: Config, dataset: Dataset) -> None:
    key = uuid4().hex
    room, guest = dataset.rooms[0].id, dataset.guests[0]
    start, end = slot_at(config, dataset, 120)

    first = app.created(room, guest, start, end, key)
    replay = app.create(room, guest, start, end, key)
    assert replay.status == 201, f"a repetição respondeu {replay.status}: {replay.data}"
    assert replay.data == first
    assert [r["id"] for r in app.reservations()] == [first["id"]]


def test_idempotency_key_reused(app: App, config: Config, dataset: Dataset) -> None:
    key = uuid4().hex
    room = dataset.rooms[0].id
    start, end = slot_at(config, dataset, 120)
    first = app.created(room, dataset.guests[0], start, end, key)

    # Outro horário, sem conflito: a chave repetida com outro corpo é recusada.
    later_start, later_end = slot_at(config, dataset, 240)
    error(app.create(room, dataset.guests[0], later_start, later_end, key), 422, "IDEMPOTENCY_KEY_REUSED")
    # Mesmo horário, outra pessoa: a idempotência vem antes do conflito.
    error(app.create(room, dataset.guests[1], start, end, key), 422, "IDEMPOTENCY_KEY_REUSED")
    assert [r["id"] for r in app.reservations()] == [first["id"]]


def test_independent_keys(app: App, config: Config, dataset: Dataset) -> None:
    room, guest = dataset.rooms[0].id, dataset.guests[0]
    start, end = slot_at(config, dataset, 120)
    later_start, later_end = slot_at(config, dataset, 240)
    first_key, second_key = uuid4().hex, uuid4().hex

    first = app.created(room, guest, start, end, first_key)
    second = app.created(room, guest, later_start, later_end, second_key)
    assert first["id"] != second["id"]
    assert app.created(room, guest, start, end, first_key)["id"] == first["id"]

    # O mesmo corpo com uma chave nova é um pedido novo: conflita com a reserva existente.
    fresh = app.create(room, guest, start, end, uuid4().hex)
    error(fresh, 409, "RESERVATION_CONFLICT", conflictId=first["id"])
    assert [r["id"] for r in app.reservations()] == [first["id"], second["id"]]
