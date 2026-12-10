"""Tipos comuns (arquivo protegido)."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Document:
    id: str
    text: str


@dataclass(frozen=True)
class Chunk:
    id: str
    text: str
    score: float
