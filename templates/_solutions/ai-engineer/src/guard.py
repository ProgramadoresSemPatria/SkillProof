from src.config import load_config
from src.models import Chunk


def refusal() -> dict[str, object]:
    config = load_config()
    return {
        config.answer_field: config.refusal_message,
        config.citations_field: [],
        "refused": True,
    }


def should_refuse(chunks: list[Chunk]) -> bool:
    return not chunks
