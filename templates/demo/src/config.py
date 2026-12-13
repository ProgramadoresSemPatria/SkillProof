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
    separator: str
    decimals: int


@lru_cache
def load_config() -> Config:
    data = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    return Config(
        seed=data["seed"],
        variant=data["variant"],
        separator=data["slug"]["separator"],
        decimals=data["stats"]["decimals"],
    )
