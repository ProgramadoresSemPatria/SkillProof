"""Etapa 2: decidir se uma linha entra no banco ou vai para `rejected_rows`."""

from src.config import Config
from src.models import Line


def check(line: Line, config: Config) -> str | None:
    """O primeiro motivo de recusa da linha (um de `REASONS`), ou None se ela é válida."""
    raise NotImplementedError("etapa 2")
