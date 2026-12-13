"""O que o grader usa para testar: o app, só por HTTP.

Nada do repositório do candidato é importado aqui.
"""

import json
import os
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path

TIMEOUT_SECONDS = 15
MAX_BODY_BYTES = 1_000_000


@dataclass(frozen=True)
class Config:
    seed: str
    separator: str
    decimals: int


def load_config() -> Config:
    default = Path(__file__).resolve().parents[1] / "skillproof.config.json"
    path = Path(os.environ.get("SKILLPROOF_CONFIG", default))
    data = json.loads(path.read_text(encoding="utf-8"))
    return Config(
        seed=data["seed"],
        separator=data["slug"]["separator"],
        decimals=data["stats"]["decimals"],
    )


@dataclass(frozen=True)
class Response:
    status: int  # 0 quando o app não respondeu
    data: dict


class App:
    def __init__(self, url: str) -> None:
        self._url = url.rstrip("/")
        # Sem proxy: o app está na rede do próprio job.
        self._opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def request(self, path: str, body: dict | None = None) -> Response:
        request = urllib.request.Request(
            self._url + path,
            data=None if body is None else json.dumps(body).encode(),
            headers={"content-type": "application/json"},
        )
        try:
            with self._opener.open(request, timeout=TIMEOUT_SECONDS) as response:
                status, raw = response.status, response.read(MAX_BODY_BYTES)
        except urllib.error.HTTPError as error:
            return Response(error.code, {})
        except OSError:
            return Response(0, {})
        try:
            data = json.loads(raw)
        except ValueError:
            data = {}
        return Response(status, data if isinstance(data, dict) else {})

    def add(self, a: float, b: float) -> float:
        response = self.request("/add", {"a": a, "b": b})
        assert response.status == 200, f"POST /add respondeu {response.status}"
        return response.data["result"]

    def slugify(self, text: str) -> str:
        response = self.request("/slugify", {"text": text})
        assert response.status == 200, f"POST /slugify respondeu {response.status}"
        return response.data["slug"]

    def stats(self, numbers: list[int]) -> Response:
        return self.request("/stats", {"numbers": numbers})
