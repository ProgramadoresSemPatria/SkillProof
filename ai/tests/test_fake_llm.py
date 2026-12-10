import pytest
from pydantic import BaseModel

from app.llm.client import LLMRequest, LLMUsage
from app.llm.fake import FakeLLM


class Pergunta(BaseModel):
    question: str


def _request(prompt: str = "gere a pergunta") -> LLMRequest:
    return LLMRequest(
        model="claude-haiku-5-5",
        system="Você é o entrevistador.",
        context="<code>def f(): ...</code>",
        prompt=prompt,
        effort="medium",
        max_tokens=1024,
    )


async def test_devolve_as_respostas_fixas_na_ordem() -> None:
    fake = FakeLLM([Pergunta(question="Por quê?"), {"question": "E o limiar?"}])

    primeira = await fake.complete(_request(), Pergunta)
    segunda = await fake.complete(_request(), Pergunta)

    assert primeira.output == Pergunta(question="Por quê?")
    # dicionários (como os exemplos do contrato) viram o modelo pedido
    assert segunda.output == Pergunta(question="E o limiar?")


async def test_devolve_o_usage_fixo_configurado() -> None:
    usage = LLMUsage(
        input_tokens=17900,
        output_tokens=140,
        cache_read_tokens=16200,
        cache_write_tokens=0,
        cost_usd_micros=1100,
        model="claude-haiku-5-5",
    )
    fake = FakeLLM([Pergunta(question="Por quê?")], usage=usage)

    result = await fake.complete(_request(), Pergunta)

    assert result.usage == usage


async def test_registra_cada_chamada_com_o_pedido_e_o_tipo_de_saida() -> None:
    fake = FakeLLM([Pergunta(question="1"), Pergunta(question="2")])

    await fake.complete(_request("pergunta 1"), Pergunta)
    await fake.complete(_request("pergunta 2"), Pergunta)

    assert [call.request.prompt for call in fake.calls] == ["pergunta 1", "pergunta 2"]
    assert all(call.output_type is Pergunta for call in fake.calls)


async def test_levanta_a_excecao_configurada_como_resposta() -> None:
    falha = RuntimeError("Claude indisponível")
    fake = FakeLLM([falha])

    with pytest.raises(RuntimeError, match="Claude indisponível"):
        await fake.complete(_request(), Pergunta)

    assert len(fake.calls) == 1


async def test_falha_quando_acabam_as_respostas() -> None:
    fake = FakeLLM([])

    with pytest.raises(AssertionError, match="sem respostas"):
        await fake.complete(_request(), Pergunta)
