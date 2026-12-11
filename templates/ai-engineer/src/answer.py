"""Etapas 2 e 3: a resposta com citações, a recusa e a nova tentativa."""

from src.llm import LLMClient
from src.models import Chunk


def answer(question: str, chunks: list[Chunk], llm: LLMClient) -> dict[str, object]:
    """A resposta no formato da variante: campo da resposta, das citações e `refused`."""
    raise NotImplementedError("etapa 2")
