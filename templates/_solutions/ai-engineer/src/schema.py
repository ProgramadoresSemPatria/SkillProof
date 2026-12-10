import json

from src.config import load_config
from src.models import Chunk


def parse_output(raw: str, chunks: list[Chunk]) -> dict[str, object]:
    config = load_config()
    data = json.loads(raw)
    if not isinstance(data, dict):
        raise ValueError("a saída não é um objeto")
    text = data.get(config.answer_field)
    citations = data.get(config.citations_field)
    known = {chunk.id for chunk in chunks}
    if not isinstance(text, str) or not text.strip():
        raise ValueError("sem resposta")
    if not isinstance(citations, list) or not citations:
        raise ValueError("sem citações")
    if not all(isinstance(item, str) and item in known for item in citations):
        raise ValueError("citação fora dos trechos recuperados")
    return {config.answer_field: text, config.citations_field: citations, "refused": False}
