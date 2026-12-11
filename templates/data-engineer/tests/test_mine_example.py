"""Exemplo de teste seu (pytest). Rode com `python -m pytest tests`. Arquivos tests/test_mine_*.py
podem mudar em qualquer etapa; os testes da plataforma ficam fora do seu repositório."""

from src.config import load_config


def test_a_variante_tem_formato_de_csv() -> None:
    config = load_config()
    assert config.delimiter != config.decimal_separator
    assert config.statuses
