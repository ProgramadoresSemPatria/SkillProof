"""Etapa 3: quando recusar."""

from src.models import Chunk


def refusal() -> dict[str, object]:
    """A resposta de recusa, no formato da variante."""
    raise NotImplementedError("etapa 3")


def should_refuse(chunks: list[Chunk]) -> bool:
    """Se não há base nos documentos para responder."""
    raise NotImplementedError("etapa 3")
