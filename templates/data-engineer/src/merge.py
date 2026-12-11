"""Etapa 3: gravar o lote sem duplicar, mesmo quando ele é reprocessado."""

import duckdb

from src.models import Order


def merge_orders(con: duckdb.DuckDBPyConnection, orders: list[Order]) -> None:
    """Grava os pedidos: para o mesmo `order_id`, fica o de `updated_at` mais recente."""
    raise NotImplementedError("etapa 3")
