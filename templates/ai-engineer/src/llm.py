"""Cliente do modelo (arquivo protegido). Nunca chama um modelo pago.

Com `LLM_URL`, envia `POST {LLM_URL}/complete` com `{"prompt", "maxTokens"}` e lê `{"text"}`:
nos testes, quem responde é o grader. Sem `LLM_URL`, responde localmente com um JSON que cita o
primeiro id entre colchetes do prompt.
"""

import json
import os
import re
import urllib.request
from typing import Protocol

from src.config import load_config

TIMEOUT_SECONDS = 10


class LLMClient(Protocol):
    def complete(self, prompt: str, *, max_tokens: int) -> str: ...


class HttpLLMClient:
    def __init__(self, url: str) -> None:
        self._url = url.rstrip("/") + "/complete"

    def complete(self, prompt: str, *, max_tokens: int) -> str:
        body = json.dumps({"prompt": prompt, "maxTokens": max_tokens}).encode()
        request = urllib.request.Request(
            self._url, data=body, headers={"content-type": "application/json"}
        )
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return json.load(response)["text"]


class FakeLLMClient:
    def complete(self, prompt: str, *, max_tokens: int) -> str:
        config = load_config()
        cited = re.search(r"\[([^\]\s]+)\]", prompt)
        return json.dumps(
            {
                config.answer_field: "Resposta do modelo falso local.",
                config.citations_field: [cited.group(1)] if cited else [],
            }
        )


def get_llm() -> LLMClient:
    url = os.environ.get("LLM_URL")
    return HttpLLMClient(url) if url else FakeLLMClient()
