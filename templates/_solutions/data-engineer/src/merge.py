"""Etapa 3: gravar o lote sem duplicar, mesmo quando ele é reprocessado."""

import duckdb
from src.models import Order, Rejected


def merge_orders(con: duckdb.DuckDBPyConnection, orders: list[Order]) -> None:
    """Grava os pedidos: para o mesmo `order_id`, fica o de `updated_at` mais recente."""
    latest: dict[str, Order] = {}
    for order in orders:
        current = latest.get(order.order_id)
        if current is None or order.updated_at > current.updated_at:
            latest[order.order_id] = order
    if not latest:
        return
    con.executemany(
        """
        INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (order_id) DO UPDATE SET
            customer_id = excluded.customer_id,
            order_date = excluded.order_date,
            amount = excluded.amount,
            status = excluded.status,
            updated_at = excluded.updated_at
        WHERE excluded.updated_at > orders.updated_at
        """,
        [
            (o.order_id, o.customer_id, o.order_date, o.amount, o.status, o.updated_at)
            for o in latest.values()
        ],
    )


def replace_file_results(
    con: duckdb.DuckDBPyConnection, source_file: str, rows_read: int, rejected: list[Rejected]
) -> None:
    """Troca as recusas e a linha do relatório do arquivo: reprocessar não duplica."""
    con.execute("DELETE FROM rejected_rows WHERE source_file = ?", [source_file])
    if rejected:
        con.executemany(
            "INSERT INTO rejected_rows VALUES (?, ?, ?, ?)",
            [(r.line.source_file, r.line.line_number, r.reason, r.line.raw) for r in rejected],
        )
    con.execute(
        "INSERT OR REPLACE INTO load_report VALUES (?, ?, ?, ?)",
        [source_file, rows_read, rows_read - len(rejected), len(rejected)],
    )
