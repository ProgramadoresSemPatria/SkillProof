"""Etapa 2: qualidade dos dados.

Os lotes desta etapa rodam uma vez e não repetem `order_id`: quem está na etapa 2 ainda não
trata reprocessamento.
"""

import pytest

from datagen import (
    INVALID_AMOUNT,
    INVALID_DATE,
    MISSING_FIELD,
    UNKNOWN_STATUS,
    Dataset,
    Scenario,
    expected_orders,
    expected_rejected,
    expected_report,
)
from harness import Warehouse


@pytest.fixture
def scenario(dataset: Dataset) -> Scenario:
    return dataset.scenarios["step2"]


@pytest.fixture
def loaded(warehouse) -> Warehouse:
    return warehouse("step2")


def _bad_lines(scenario: Scenario, reason: str, precedence: bool = False) -> dict[tuple[str, int], str]:
    """(arquivo, linha) → texto das linhas recusadas por `reason`."""
    lines = {}
    for csv_file in scenario.batches["lote-1"]:
        for number, row in enumerate(csv_file.rows, start=2):
            if row.reason == reason and row.precedence == precedence:
                lines[(csv_file.name, number)] = row.text
    return lines


def _assert_rejected_as(loaded: Warehouse, lines: dict[tuple[str, int], str], reason: str) -> None:
    assert lines, "o cenário não gerou linhas para este motivo"
    for key, text in lines.items():
        found = loaded.rejected.get(key)
        assert found is not None, f"linha {key[1]} de {key[0]} não foi recusada: {text!r}"
        assert found[0] == reason, (
            f"linha {key[1]} de {key[0]} ({text!r}): esperado {reason}, veio {found[0]}"
        )


def test_loads_only_valid_rows(loaded: Warehouse, scenario: Scenario) -> None:
    assert loaded.orders == expected_orders(scenario)


def test_rejects_missing_fields(loaded: Warehouse, scenario: Scenario) -> None:
    _assert_rejected_as(loaded, _bad_lines(scenario, MISSING_FIELD), MISSING_FIELD)


def test_rejects_invalid_dates(loaded: Warehouse, scenario: Scenario) -> None:
    _assert_rejected_as(loaded, _bad_lines(scenario, INVALID_DATE), INVALID_DATE)


def test_rejects_invalid_amounts(loaded: Warehouse, scenario: Scenario) -> None:
    _assert_rejected_as(loaded, _bad_lines(scenario, INVALID_AMOUNT), INVALID_AMOUNT)


def test_rejects_unknown_status(loaded: Warehouse, scenario: Scenario) -> None:
    _assert_rejected_as(loaded, _bad_lines(scenario, UNKNOWN_STATUS), UNKNOWN_STATUS)


def test_first_failing_rule_wins(loaded: Warehouse, scenario: Scenario) -> None:
    for reason in (MISSING_FIELD, INVALID_DATE, INVALID_AMOUNT):
        _assert_rejected_as(loaded, _bad_lines(scenario, reason, precedence=True), reason)


def test_keeps_file_line_and_raw_text(loaded: Warehouse, scenario: Scenario) -> None:
    assert loaded.rejected == expected_rejected(scenario)


def test_quality_report_per_file(loaded: Warehouse, scenario: Scenario) -> None:
    assert loaded.report == expected_report(scenario)
