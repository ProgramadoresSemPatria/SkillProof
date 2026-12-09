"""FakeLLM: respostas fixas e registro das chamadas, para os testes não chamarem o Claude."""

from collections import deque
from collections.abc import Iterable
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

    def __init__(self, responses: Iterable[FakeResponse], usage: LLMUsage = DEFAULT_USAGE) -> None:
        self._responses = deque(responses)
        self._usage = usage
        self.calls: list[FakeCall] = []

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
