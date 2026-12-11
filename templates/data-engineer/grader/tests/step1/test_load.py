"""Etapa 1: carga tipada.

Os lotes desta etapa só têm linhas válidas e `order_id` sem repetição: quem está na etapa 1 ainda
não trata recusas nem reprocessamento.
"""

import pytest

from datagen import Dataset, Order, Scenario, expected_orders
from harness import Warehouse


@pytest.fixture
def scenario(dataset: Dataset) -> Scenario:
    return dataset.scenarios["step1"]


@pytest.fixture
def loaded(warehouse) -> Warehouse:
    return warehouse("step1")


def _column(orders: dict[str, Order], name: str) -> dict[str, object]:
    return {order_id: getattr(order, name) for order_id, order in orders.items()}


def test_loads_every_row(loaded: Warehouse, scenario: Scenario) -> None:
    expected = expected_orders(scenario)
    assert sorted(loaded.orders) == sorted(expected)


def test_reads_crlf_file(loaded: Warehouse, scenario: Scenario) -> None:
    crlf = next(f for f in scenario.batches["lote-1"] if f.newline == "\r\n")
    for row in crlf.rows:
        assert loaded.orders.get(row.order.order_id) == row.order, f"{crlf.name}: {row.text!r}"


def test_parses_dates(loaded: Warehouse, scenario: Scenario) -> None:
    expected = expected_orders(scenario)
    assert _column(loaded.orders, "order_date") == _column(expected, "order_date")


def test_parses_amounts(loaded: Warehouse, scenario: Scenario) -> None:
    expected = expected_orders(scenario)
    assert _column(loaded.orders, "amount") == _column(expected, "amount")


def test_normalizes_text(loaded: Warehouse, scenario: Scenario) -> None:
    expected = expected_orders(scenario)
    assert _column(loaded.orders, "customer_id") == _column(expected, "customer_id")
    assert _column(loaded.orders, "status") == _column(expected, "status")


def test_parses_updated_at(loaded: Warehouse, scenario: Scenario) -> None:
    expected = expected_orders(scenario)
    assert _column(loaded.orders, "updated_at") == _column(expected, "updated_at")
