"""Lê `skillproof.config.json`, os valores da sua variante (arquivo protegido)."""

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

CONFIG_PATH = Path(__file__).resolve().parents[1] / "skillproof.config.json"


@dataclass(frozen=True)
class Config:
    seed: str
    variant: str
    top_k: int
    min_score: float
    answer_field: str
    citations_field: str
    max_attempts: int
    max_output_tokens: int
    refusal_message: str


@lru_cache
def load_config() -> Config:
    data = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    return Config(
        seed=data["seed"],
        variant=data["variant"],
        top_k=data["retrieval"]["topK"],
        min_score=data["retrieval"]["minScore"],
        answer_field=data["output"]["answerField"],
        citations_field=data["output"]["citationsField"],
        max_attempts=data["generation"]["maxAttempts"],
        max_output_tokens=data["generation"]["maxOutputTokens"],
        refusal_message=data["generation"]["refusalMessage"],
    )
