"""Etapa 2: validação da saída do modelo."""

from src.models import Chunk


def parse_output(raw: str, chunks: list[Chunk]) -> dict[str, object]:
    """Valida o JSON do modelo contra o schema da variante; `ValueError` se for inválido."""
    raise NotImplementedError("etapa 2")
