"""Interface do modelo de linguagem usada pelos endpoints do apps/ai.

O cliente real (Claude, T44) e o FakeLLM dos testes implementam o mesmo Protocol.
"""

from dataclasses import dataclass
from typing import Literal, Protocol

from pydantic import BaseModel

Effort = Literal["low", "medium", "high"]


@dataclass(frozen=True)
class LLMRequest:
    """Um pedido ao modelo, na ordem do cache de prompt.

    `system` e `context` são o prefixo estável (instruções, rubrica, enunciado, código do
    candidato como dado delimitado) e recebem cache; `prompt` é a parte que muda a cada chamada.
    """

    model: str
    system: str
    context: str
    prompt: str
    effort: Effort
    max_tokens: int


@dataclass(frozen=True)
class LLMUsage:
    """Consumo de uma chamada; vira o `usage` das respostas do contrato."""

    input_tokens: int
    output_tokens: int
    cache_read_tokens: int
    cache_write_tokens: int
    cost_usd_micros: int
    model: str


@dataclass(frozen=True)
class LLMResult[OutputT: BaseModel]:
    output: OutputT
    usage: LLMUsage


class LLMClient(Protocol):
    async def complete[OutputT: BaseModel](
        self, request: LLMRequest, output_type: type[OutputT]
    ) -> LLMResult[OutputT]:
        """Chama o modelo e devolve a saída validada em `output_type`."""
        ...

    async def count_tokens(self, *, model: str, system: str, content: str) -> int:
        """Conta os tokens de entrada de um pedido (o corte de código da revisão usa isto)."""
        ...
