"""Etapa 1: criar e listar com validação de entrada.

Nada aqui cria duas reservas que se cruzem, nem com o intervalo da variante: quem está na
etapa 1 ainda não trata conflito.
"""

from datagen import Dataset
from harness import App, Config, at, error, instant

# Reservas da mesma sala ficam a 2 h uma da outra: mais que um slot e o maior buffer.
SPACING = 120


def test_creates_reservation(app: App, config: Config, dataset: Dataset) -> None:
    room, guest = dataset.rooms[0].id, dataset.guests[0]
    start = at(dataset.day, config.open_hour * 60 + config.slot)
    end = at(dataset.day, config.open_hour * 60 + 3 * config.slot)
    data = app.created(room, guest, start, end)
    assert set(data) == {"id", "roomId", "guest", "start", "end"}, data
    assert (data["roomId"], data["guest"]) == (room, guest)
    assert (instant(data["start"]), instant(data["end"])) == (instant(start), instant(end))

    later = app.created(
        room,
        dataset.guests[1],
        at(dataset.day, config.open_hour * 60 + SPACING + config.slot),
        at(dataset.day, config.open_hour * 60 + SPACING + 2 * config.slot),
    )
    assert later["id"] != data["id"]


def test_lists_sorted_by_start(app: App, config: Config, dataset: Dataset) -> None:
    first, second = dataset.rooms[0].id, dataset.rooms[1].id
    base = config.open_hour * 60
    ids = {}
    for order in (2, 0, 1):
        start = base + order * SPACING
        ids[order] = app.created(
            first, dataset.guests[order], at(dataset.day, start), at(dataset.day, start + config.slot)
        )["id"]
    other = app.created(
        second,
        dataset.guests[3],
        at(dataset.day, base + config.slot),
        at(dataset.day, base + 2 * config.slot),
    )["id"]

    assert [r["id"] for r in app.reservations(first)] == [ids[0], ids[1], ids[2]]
    assert [r["id"] for r in app.reservations(second)] == [other]
    everything = app.reservations()
    assert [r["id"] for r in everything] == [ids[0], other, ids[1], ids[2]]
    assert [instant(r["start"]) for r in everything] == sorted(instant(r["start"]) for r in everything)


def test_rejects_missing_fields(app: App, config: Config, dataset: Dataset) -> None:
    valid = {
        "roomId": dataset.rooms[0].id,
        "guest": dataset.guests[0],
        "start": at(dataset.day, config.open_hour * 60),
        "end": at(dataset.day, config.open_hour * 60 + config.slot),
    }
    for field in valid:
        body = {key: value for key, value in valid.items() if key != field}
        error(app.request("POST", "/reservations", body), 400, "VALIDATION_ERROR", field=field)
    for field, value in (("guest", ""), ("guest", 42), ("roomId", ""), ("roomId", None)):
        body = {**valid, field: value}
        error(app.request("POST", "/reservations", body), 400, "VALIDATION_ERROR", field=field)
    assert app.reservations() == []


def test_rejects_invalid_dates(app: App, config: Config, dataset: Dataset) -> None:
    room, guest = dataset.rooms[0].id, dataset.guests[0]
    start = config.open_hour * 60 + 2 * config.slot
    error(
        app.create(room, guest, "amanhã cedo", at(dataset.day, start)), 400, "VALIDATION_ERROR", field="start"
    )
    error(app.create(room, guest, at(dataset.day, start), "depois"), 400, "VALIDATION_ERROR", field="end")
    same = at(dataset.day, start)
    error(app.create(room, guest, same, same), 400, "VALIDATION_ERROR", field="end")
    before = at(dataset.day, start - config.slot)
    error(app.create(room, guest, same, before), 400, "VALIDATION_ERROR", field="end")
    assert app.reservations() == []


def test_enforces_slot(app: App, config: Config, dataset: Dataset) -> None:
    room, guest = dataset.rooms[0].id, dataset.guests[0]
    start = config.open_hour * 60 + config.slot
    off = start + 5  # 5 minutos fora de qualquer slot de 15 ou 30
    error(
        app.create(room, guest, at(dataset.day, off), at(dataset.day, start + 2 * config.slot)),
        400,
        "VALIDATION_ERROR",
        field="start",
    )
    error(
        app.create(room, guest, at(dataset.day, start), at(dataset.day, off + config.slot)),
        400,
        "VALIDATION_ERROR",
        field="end",
    )
    assert app.reservations() == []
    app.created(room, guest, at(dataset.day, start), at(dataset.day, start + config.slot))


def test_enforces_max_duration(app: App, config: Config, dataset: Dataset) -> None:
    guest = dataset.guests[0]
    start = config.open_hour * 60
    too_long = app.create(
        dataset.rooms[1].id,
        guest,
        at(dataset.day, start),
        at(dataset.day, start + config.max_duration + config.slot),
    )
    error(too_long, 400, "VALIDATION_ERROR", field="end")
    app.created(
        dataset.rooms[0].id, guest, at(dataset.day, start), at(dataset.day, start + config.max_duration)
    )


def test_enforces_opening_hours(app: App, config: Config, dataset: Dataset) -> None:
    guest = dataset.guests[0]
    opening, closing = config.open_hour * 60, config.close_hour * 60
    early = app.create(
        dataset.rooms[0].id,
        guest,
        at(dataset.day, opening - config.slot),
        at(dataset.day, opening + config.slot),
    )
    error(early, 400, "VALIDATION_ERROR", field="start")
    late = app.create(
        dataset.rooms[0].id,
        guest,
        at(dataset.day, closing - config.slot),
        at(dataset.day, closing + config.slot),
    )
    error(late, 400, "VALIDATION_ERROR", field="end")
    assert app.reservations() == []
    app.created(dataset.rooms[0].id, guest, at(dataset.day, opening), at(dataset.day, opening + config.slot))
    app.created(dataset.rooms[1].id, guest, at(dataset.day, closing - config.slot), at(dataset.day, closing))


def test_unknown_room(app: App, config: Config, dataset: Dataset, other_dataset: Dataset) -> None:
    start = config.open_hour * 60
    unknown = app.create(
        other_dataset.rooms[0].id,
        dataset.guests[0],
        at(dataset.day, start),
        at(dataset.day, start + config.slot),
    )
    error(unknown, 404, "ROOM_NOT_FOUND")
    assert app.reservations() == []

    # Depois de um reset com outras salas, as antigas deixam de existir.
    app.reset(other_dataset.rooms)
    day = other_dataset.day
    created = app.created(
        other_dataset.rooms[0].id, other_dataset.guests[0], at(day, start), at(day, start + config.slot)
    )
    assert created["roomId"] == other_dataset.rooms[0].id
    gone = app.create(dataset.rooms[0].id, dataset.guests[0], at(day, start), at(day, start + config.slot))
    error(gone, 404, "ROOM_NOT_FOUND")
