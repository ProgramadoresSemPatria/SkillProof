"""O que o grader usa para testar: o app, só por HTTP, e o modelo falso que o app chama.

Nada do repositório do candidato é importado aqui.
"""

import json
import os
import threading
import urllib.error
import urllib.request
from dataclasses import asdict, dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from uuid import uuid4

from datagen import Document

TIMEOUT_SECONDS = 15
MAX_BODY_BYTES = 1_000_000


@dataclass(frozen=True)
class Config:
    seed: str
    top_k: int
    min_score: float
    answer_field: str
    citations_field: str
    max_attempts: int
    max_output_tokens: int
    refusal_message: str


def load_config() -> Config:
    default = Path(__file__).resolve().parents[1] / "skillproof.config.json"
    path = Path(os.environ.get("SKILLPROOF_CONFIG", default))
    data = json.loads(path.read_text(encoding="utf-8"))
    return Config(
        seed=data["seed"],
        top_k=data["retrieval"]["topK"],
        min_score=data["retrieval"]["minScore"],
        answer_field=data["output"]["answerField"],
        citations_field=data["output"]["citationsField"],
        max_attempts=data["generation"]["maxAttempts"],
        max_output_tokens=data["generation"]["maxOutputTokens"],
        refusal_message=data["generation"]["refusalMessage"],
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

    def index(self, documents: tuple[Document, ...]) -> None:
        response = self.request("/index", {"documents": [asdict(d) for d in documents]})
        assert response.status == 200, f"POST /index respondeu {response.status}"
        assert response.data == {"indexed": len(documents)}

    def retrieve(self, query: str) -> list[dict]:
        response = self.request("/retrieve", {"query": query})
        assert response.status == 200, f"POST /retrieve respondeu {response.status}"
        chunks = response.data.get("chunks")
        assert isinstance(chunks, list)
        for chunk in chunks:
            assert isinstance(chunk["id"], str) and isinstance(chunk["text"], str)
            assert isinstance(chunk["score"], int | float)
        return chunks

    def answer(self, question: str) -> dict:
        response = self.request("/answer", {"question": question})
        assert response.status == 200, f"POST /answer respondeu {response.status}"
        return response.data


@dataclass(frozen=True)
class Call:
    prompt: str
    max_tokens: int


class FakeLLM:
    """Serve `POST /complete`. `script` define as respostas; a última se repete."""

    def __init__(self, host: str, port: int) -> None:
        self.calls: list[Call] = []
        self._replies: tuple[str, ...] = ("",)
        llm = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self) -> None:
                length = min(int(self.headers.get("content-length", 0)), MAX_BODY_BYTES)
                body = json.loads(self.rfile.read(length))
                reply = llm._replies[min(len(llm.calls), len(llm._replies) - 1)]
                llm.calls.append(Call(body["prompt"], body["maxTokens"]))
                payload = json.dumps({"text": reply}).encode()
                self.send_response(200)
                self.send_header("content-type", "application/json")
                self.send_header("content-length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

            def log_message(self, *args: object) -> None:
                pass

        self._server = ThreadingHTTPServer((host, port), Handler)
        threading.Thread(target=self._server.serve_forever, daemon=True).start()

    def script(self, *replies: str) -> None:
        self._replies = replies
        self.calls = []

    def close(self) -> None:
        self._server.shutdown()
        self._server.server_close()


def model_text() -> str:
    """Um texto que o app não tem como adivinhar, com acentos."""
    return f"Devolução em até 30 dias, código {uuid4().hex[:8]}."


def model_reply(config: Config, text: str, citations: list[str]) -> str:
    return json.dumps({config.answer_field: text, config.citations_field: citations})
