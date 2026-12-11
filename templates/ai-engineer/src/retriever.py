"""Etapa 1: a busca."""

from src.index import VectorIndex
from src.models import Chunk


def retrieve(query: str, index: VectorIndex) -> list[Chunk]:
    """Os trechos relevantes para `query`, respeitando `top_k` e `min_score` da variante."""
    raise NotImplementedError("etapa 1")
