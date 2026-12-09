"""Cliente do Claude (T44): implementa `LLMClient` sobre o SDK `anthropic`."""

from dataclasses import dataclass
from decimal import Decimal

from anthropic import AsyncAnthropic, transform_schema
from anthropic.types import Message
from pydantic import BaseModel, ValidationError

from app.llm.client import LLMRequest, LLMResult, LLMUsage


class LLMUpstreamError(Exception):
    """Falha da chamada ao Claude que o apps/api trata como erro 502, com retry na fila."""

    status_code = 502


@dataclass(frozen=True)
class Price:
    """US$ por milhão de tokens (equivale a micro-US$ por token)."""

    input: Decimal
    cache_write: Decimal  # cache de 5 minutos, o padrão de `cache_control: ephemeral`
    cache_read: Decimal
    output: Decimal


def _price(input: str, cache_write: str, cache_read: str, output: str) -> Price:
    return Price(Decimal(input), Decimal(cache_write), Decimal(cache_read), Decimal(output))


# Fonte: https://platform.claude.com/docs/en/about-claude/pricing (conferido em 2026-12-09).
# O Haiku 5.5 cobra mais quando o prompt (entrada + leitura + escrita de cache) passa de 100 mil.
LONG_PROMPT_TOKENS = 100_000
PRICES: dict[str, Price] = {
    "claude-haiku-5-5": _price("0.10", "0.125", "0.01", "0.50"),
    "claude-sonnet-5-5": _price("2", "2.50", "0.10", "10"),
}
LONG_PROMPT_PRICES: dict[str, Price] = {
    "claude-haiku-5-5": _price("0.50", "0.625", "0.05", "2.50"),
}


def cost_usd_micros(
    model: str, *, input: int, output: int, cache_read: int, cache_write: int
) -> int:
    prompt_tokens = input + cache_read + cache_write
    table = LONG_PROMPT_PRICES if prompt_tokens > LONG_PROMPT_TOKENS else PRICES
    price = table.get(model) or PRICES.get(model)
    if price is None:
        raise LLMUpstreamError(f"sem preço para o modelo {model}: adicione-o em PRICES")
    total = (
        input * price.input
        + cache_write * price.cache_write
        + cache_read * price.cache_read
        + output * price.output
    )
    return round(total)


class ClaudeLLM:
    def __init__(self, client: AsyncAnthropic) -> None:
        self._client = client

    async def complete[OutputT: BaseModel](
        self, request: LLMRequest, output_type: type[OutputT]
    ) -> LLMResult[OutputT]:
        response: Message = await self._client.messages.create(
            model=request.model,
            max_tokens=request.max_tokens,
            system=[{"type": "text", "text": request.system}],
            messages=[
                {
                    "role": "user",
                    "content": [
                        # O breakpoint cobre `system` + `context`: o prefixo estável.
                        {
                            "type": "text",
                            "text": request.context,
                            "cache_control": {"type": "ephemeral"},
                        },
                        {"type": "text", "text": request.prompt},
                    ],
                }
            ],
            output_config={
                "effort": request.effort,
                "format": {"type": "json_schema", "schema": transform_schema(output_type)},
            },
        )

        if response.stop_reason != "end_turn":
            raise LLMUpstreamError(f"o Claude parou com stop_reason={response.stop_reason}")

        text = next((block.text for block in response.content if block.type == "text"), "")
        try:
            output = output_type.model_validate_json(text)
        except ValidationError as error:
            raise LLMUpstreamError(f"resposta fora do schema: {error}") from error

        return LLMResult(output=output, usage=self._usage(request.model, response))

    @staticmethod
    def _usage(model: str, response: Message) -> LLMUsage:
        usage = response.usage
        cache_read = usage.cache_read_input_tokens or 0
        cache_write = usage.cache_creation_input_tokens or 0
        return LLMUsage(
            input_tokens=usage.input_tokens,
            output_tokens=usage.output_tokens,
            cache_read_tokens=cache_read,
            cache_write_tokens=cache_write,
            cost_usd_micros=cost_usd_micros(
                model,
                input=usage.input_tokens,
                output=usage.output_tokens,
                cache_read=cache_read,
                cache_write=cache_write,
            ),
            model=model,
        )
