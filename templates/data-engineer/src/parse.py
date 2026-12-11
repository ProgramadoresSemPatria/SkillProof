"""Etapa 1: ler o CSV e converter cada linha num pedido tipado."""

from pathlib import Path

from src.config import Config
from src.models import Line, Order


def read_lines(path: Path, config: Config) -> list[Line]:
    """As linhas de dados do arquivo, sem o cabeçalho, com o número da linha no arquivo."""
    raise NotImplementedError("etapa 1")


def parse_order(line: Line, config: Config) -> Order:
    """O pedido da linha: campos sem espaços nas pontas, data e valor no formato da variante."""
    raise NotImplementedError("etapa 1")
