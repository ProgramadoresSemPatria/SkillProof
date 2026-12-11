from src.embeddings import embed
from src.models import Chunk, Document


class VectorIndex:
    def __init__(self) -> None:
        self._entries: list[tuple[Document, list[float]]] = []

    def add(self, documents: list[Document]) -> None:
        self._entries.extend((document, embed(document.text)) for document in documents)

    def search(self, vector: list[float], k: int) -> list[Chunk]:
        scored = [
            Chunk(
                id=document.id,
                text=document.text,
                score=sum(a * b for a, b in zip(vector, other, strict=True)),
            )
            for document, other in self._entries
        ]
        return sorted(scored, key=lambda chunk: chunk.score, reverse=True)[:k]
