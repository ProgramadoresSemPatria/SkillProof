"""Etapa 1: o índice dos documentos."""

from src.models import Chunk, Document


class VectorIndex:
    def add(self, documents: list[Document]) -> None:
        """Guarda os documentos para a busca."""
        raise NotImplementedError("etapa 1")

    def search(self, vector: list[float], k: int) -> list[Chunk]:
        """Os `k` trechos mais parecidos com `vector`, do maior score para o menor."""
        raise NotImplementedError("etapa 1")
