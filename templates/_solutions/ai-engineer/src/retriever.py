from src.config import load_config
from src.embeddings import embed
from src.index import VectorIndex
from src.models import Chunk


def retrieve(query: str, index: VectorIndex) -> list[Chunk]:
    config = load_config()
    hits = index.search(embed(query), config.top_k)
    return [chunk for chunk in hits if chunk.score >= config.min_score]
