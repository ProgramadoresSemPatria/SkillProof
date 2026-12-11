"""Lê `skillproof.config.json`, os valores da sua variante (arquivo protegido)."""

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

CONFIG_PATH = Path(__file__).resolve().parents[1] / "skillproof.config.json"

# Formato da variante → formato do `datetime.strptime`.
DATE_PATTERNS = {
    "YYYY-MM-DD": "%Y-%m-%d",
    "DD/MM/YYYY": "%d/%m/%Y",
    "MM/DD/YYYY": "%m/%d/%Y",
    "DD.MM.YYYY": "%d.%m.%Y",
}


@dataclass(frozen=True)
class Config:
    seed: str
    variant: str
    delimiter: str
    decimal_separator: str
    date_format: str  # como no STEPS.md, por exemplo "DD/MM/YYYY"
    statuses: tuple[str, ...]

    @property
    def date_pattern(self) -> str:
        """O `date_format` no formato do `datetime.strptime`, por exemplo "%d/%m/%Y"."""
        return DATE_PATTERNS[self.date_format]


@lru_cache
def load_config() -> Config:
    data = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    return Config(
        seed=data["seed"],
        variant=data["variant"],
        delimiter=data["csv"]["delimiter"],
        decimal_separator=data["csv"]["decimalSeparator"],
        date_format=data["csv"]["dateFormat"],
        statuses=tuple(data["statuses"]),
    )
