"""FakeLLM: respostas fixas e registro das chamadas, para os testes não chamarem o Claude."""

from collections import deque
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from typing import Any

from pydantic import BaseModel

from app.llm.client import LLMRequest, LLMResult, LLMUsage

DEFAULT_USAGE = LLMUsage(
    input_tokens=0,
    output_tokens=0,
    cache_read_tokens=0,
    cache_write_tokens=0,
    cost_usd_micros=0,
    model="fake-llm",
)

FakeResponse = BaseModel | dict[str, Any] | Exception


@dataclass(frozen=True)
class FakeCall:
    request: LLMRequest
    output_type: type[BaseModel]


class FakeLLM:
    """Devolve as respostas na ordem dada. Uma exceção na lista é levantada naquela chamada."""

    def __init__(
        self,
        responses: Iterable[FakeResponse],
        usage: LLMUsage = DEFAULT_USAGE,
        token_counter: Callable[[str], int] = lambda text: len(text) // 4,
    ) -> None:
        self._responses = deque(responses)
        self._usage = usage
        self._token_counter = token_counter
        self.calls: list[FakeCall] = []
        self.count_calls: list[str] = []

    async def count_tokens(self, *, model: str, system: str, content: str) -> int:
        text = system + content
        self.count_calls.append(text)
        return self._token_counter(text)

    async def complete[OutputT: BaseModel](
        self, request: LLMRequest, output_type: type[OutputT]
    ) -> LLMResult[OutputT]:
        self.calls.append(FakeCall(request=request, output_type=output_type))
        assert self._responses, "FakeLLM sem respostas para esta chamada"
        response = self._responses.popleft()
        if isinstance(response, Exception):
            raise response
        if isinstance(response, BaseModel):
            response = response.model_dump()
        return LLMResult(output=output_type.model_validate(response), usage=self._usage)
