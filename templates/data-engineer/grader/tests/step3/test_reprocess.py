"""Etapa 3: reprocessamento sem duplicar.

`step3-rerun` roda o mesmo lote duas vezes. `step3-updates` roda o lote 1, o lote 2 (com
atualizações mais novas e mais velhas, pedidos novos e o mesmo pedido mais de uma vez) e de novo
o lote 1.
"""

import pytest

from datagen import Dataset, Order, Scenario, expected_orders, expected_rejected, expected_report
from harness import Warehouse


@pytest.fixture
def rerun(dataset: Dataset) -> Scenario:
    return dataset.scenarios["step3-rerun"]


@pytest.fixture
def updates(dataset: Dataset) -> Scenario:
    return dataset.scenarios["step3-updates"]


def _versions(scenario: Scenario, batch: str, order_id: str) -> list[Order]:
    return [
        row.order
        for csv_file in scenario.batches[batch]
        for row in csv_file.rows
        if row.order is not None and row.order.order_id == order_id
    ]


def _assert_orders(loaded: Warehouse, expected: dict[str, Order], ids: tuple[str, ...]) -> None:
    assert ids, "o cenário não gerou pedidos para este caso"
    for order_id in ids:
        assert loaded.orders.get(order_id) == expected[order_id], order_id


def test_rerun_keeps_orders(warehouse, rerun: Scenario) -> None:
    assert warehouse("step3-rerun").orders == expected_orders(rerun)


def test_rerun_keeps_rejected_rows(warehouse, rerun: Scenario) -> None:
    assert warehouse("step3-rerun").rejected == expected_rejected(rerun)


def test_rerun_keeps_one_report_row_per_file(warehouse, rerun: Scenario) -> None:
    assert warehouse("step3-rerun").report == expected_report(rerun)


def test_newer_update_wins(warehouse, updates: Scenario) -> None:
    loaded = warehouse("step3-updates")
    newest = {
        order_id: max(_versions(updates, "lote-2", order_id), key=lambda o: o.updated_at)
        for order_id in updates.groups["newer"]
    }
    _assert_orders(loaded, newest, updates.groups["newer"])


def test_older_update_ignored(warehouse, updates: Scenario) -> None:
    loaded = warehouse("step3-updates")
    first = {order_id: _versions(updates, "lote-1", order_id)[0] for order_id in updates.groups["stale"]}
    _assert_orders(loaded, first, updates.groups["stale"])


def test_latest_duplicate_in_batch_wins(warehouse, updates: Scenario) -> None:
    loaded = warehouse("step3-updates")
    latest = {
        order_id: max(_versions(updates, "lote-2", order_id), key=lambda o: o.updated_at)
        for order_id in updates.groups["duplicates"]
    }
    _assert_orders(loaded, latest, updates.groups["duplicates"])


def test_replaying_an_old_batch_keeps_newer_data(warehouse, updates: Scenario) -> None:
    loaded = warehouse("step3-updates")
    assert loaded.orders == expected_orders(updates)
    assert loaded.report == expected_report(updates)
