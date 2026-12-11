"""Etapa 2: decidir se uma linha entra no banco ou vai para `rejected_rows`."""

from decimal import InvalidOperation

from src.config import Config
from src.models import COLUMNS, INVALID_AMOUNT, INVALID_DATE, MISSING_FIELD, UNKNOWN_STATUS, Line
from src.parse import parse_amount, parse_date, parse_timestamp


def check(line: Line, config: Config) -> str | None:
    """O primeiro motivo de recusa da linha (um de `REASONS`), ou None se ela é válida."""
    fields = [f.strip() for f in line.fields]
    if len(fields) != len(COLUMNS) or not all(fields):
        return MISSING_FIELD
    _, _, order_date, amount, status, updated_at = fields
    try:
        parse_date(order_date, config)
        parse_timestamp(updated_at)
    except ValueError:
        return INVALID_DATE
    try:
        value = parse_amount(amount, config)
        if not value.is_finite() or value <= 0:
            return INVALID_AMOUNT
    except InvalidOperation:
        return INVALID_AMOUNT
    if status.lower() not in config.statuses:
        return UNKNOWN_STATUS
    return None
