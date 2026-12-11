"""O que o grader usa para testar: o app, só por HTTP.

Nada do repositório do candidato é importado aqui.
"""

import json
import os
import urllib.error
import urllib.request
from dataclasses import asdict, dataclass
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

from datagen import Room

TIMEOUT_SECONDS = 15
MAX_BODY_BYTES = 1_000_000


@dataclass(frozen=True)
class Config:
    seed: str
    slot: int
    max_duration: int
    open_hour: int
    close_hour: int
    buffer: int

    @property
    def gap(self) -> int:
        """O menor intervalo em slots inteiros que respeita o buffer."""
        return -(-self.buffer // self.slot) * self.slot


def load_config() -> Config:
    default = Path(__file__).resolve().parents[1] / "skillproof.config.json"
    path = Path(os.environ.get("SKILLPROOF_CONFIG", default))
    data = json.loads(path.read_text(encoding="utf-8"))
    schedule = data["schedule"]
    return Config(
        seed=data["seed"],
        slot=schedule["slotMinutes"],
        max_duration=schedule["maxDurationMinutes"],
        open_hour=schedule["openHour"],
        close_hour=schedule["closeHour"],
        buffer=schedule["bufferMinutes"],
    )


def at(day: date, minute: int) -> str:
    """Instante ISO 8601 em UTC, `minute` minutos depois da meia-noite de `day`."""
    moment = datetime(day.year, day.month, day.day, tzinfo=UTC) + timedelta(minutes=minute)
    return moment.strftime("%Y-%m-%dT%H:%M:%SZ")


def instant(value: object) -> datetime:
    assert isinstance(value, str), f"data não é texto: {value!r}"
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


@dataclass(frozen=True)
class Response:
    status: int  # 0 quando o app não respondeu
    data: dict


class App:
    def __init__(self, url: str) -> None:
        self._url = url.rstrip("/")
        # Sem proxy: o app está na rede do próprio job.
        self._opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def request(
        self,
        method: str,
        path: str,
        body: object | None = None,
        headers: dict[str, str] | None = None,
    ) -> Response:
        request = urllib.request.Request(
            self._url + path,
            data=None if body is None else json.dumps(body).encode(),
            headers={"content-type": "application/json", **(headers or {})},
            method=method,
        )
        try:
            with self._opener.open(request, timeout=TIMEOUT_SECONDS) as response:
                status, raw = response.status, response.read(MAX_BODY_BYTES)
        except urllib.error.HTTPError as error:
            status, raw = error.code, error.read(MAX_BODY_BYTES)
        except OSError:
            return Response(0, {})
        try:
            data = json.loads(raw) if raw else {}
        except ValueError:
            data = {}
        return Response(status, data if isinstance(data, dict) else {})

    def reset(self, rooms: tuple[Room, ...]) -> None:
        response = self.request("POST", "/reset", {"rooms": [asdict(room) for room in rooms]})
        assert response.status == 200, f"POST /reset respondeu {response.status}"

    def create(self, room: str, guest: str, start: str, end: str, key: str | None = None) -> Response:
        body = {"roomId": room, "guest": guest, "start": start, "end": end}
        headers = {"idempotency-key": key} if key is not None else None
        return self.request("POST", "/reservations", body, headers)

    def created(self, room: str, guest: str, start: str, end: str, key: str | None = None) -> dict:
        response = self.create(room, guest, start, end, key)
        assert response.status == 201, f"POST /reservations respondeu {response.status}: {response.data}"
        data = response.data
        assert isinstance(data.get("id"), str) and data["id"], data
        # A resposta é a reserva criada: a sala, a pessoa e o horário do pedido.
        assert (data.get("roomId"), data.get("guest")) == (room, guest), data
        assert (instant(data.get("start")), instant(data.get("end"))) == (instant(start), instant(end)), data
        return data

    def reservations(self, room: str | None = None) -> list[dict]:
        path = "/reservations" if room is None else f"/reservations?roomId={room}"
        response = self.request("GET", path)
        assert response.status == 200, f"GET {path} respondeu {response.status}"
        reservations = response.data.get("reservations")
        assert isinstance(reservations, list), response.data
        return reservations

    def cancel(self, reservation_id: str) -> Response:
        return self.request("DELETE", f"/reservations/{reservation_id}")


def error(response: Response, status: int, code: str, **details: object) -> None:
    """Confere status e corpo de erro: `{"error": code, ...details}`."""
    assert response.status == status, f"esperado {status}, veio {response.status}: {response.data}"
    assert response.data.get("error") == code, response.data
    for key, value in details.items():
        assert response.data.get(key) == value, response.data
