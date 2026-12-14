"""Dependências das rotas: o cliente do Claude e os modelos, que vêm do ambiente."""

import os
from functools import lru_cache

from anthropic import AsyncAnthropic

from app.llm.claude import PRICES, ClaudeLLM
from app.llm.client import LLMClient


@lru_cache
def get_llm() -> LLMClient:
    # Lê ANTHROPIC_API_KEY do ambiente. Os testes trocam esta dependência pelo FakeLLM.
    return ClaudeLLM(AsyncAnthropic())


def _model_from_env(name: str) -> str:
    model = os.environ.get(name)
    if not model:
        raise RuntimeError(f"variável de ambiente {name} não definida")
    # Sem preço, o custo da chamada paga não entra no teto: recusa antes de chamar.
    if model not in PRICES:
        raise RuntimeError(f"{name}={model} sem preço em PRICES (app/llm/claude.py)")
    return model


def review_model() -> str:
    return _model_from_env("REVIEW_MODEL")


def interview_model() -> str:
    return _model_from_env("INTERVIEW_MODEL")


def evaluate_model() -> str:
    return _model_from_env("EVALUATE_MODEL")
