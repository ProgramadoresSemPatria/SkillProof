"""Tipos do ETL (arquivo protegido)."""

from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal

# Ordem dos campos no cabeçalho de todo CSV de pedidos.
COLUMNS = ("order_id", "customer_id", "order_date", "amount", "status", "updated_at")

# Motivos de recusa da etapa 2, na ordem em que são conferidos.
MISSING_FIELD = "MISSING_FIELD"
INVALID_DATE = "INVALID_DATE"
INVALID_AMOUNT = "INVALID_AMOUNT"
UNKNOWN_STATUS = "UNKNOWN_STATUS"
REASONS = (MISSING_FIELD, INVALID_DATE, INVALID_AMOUNT, UNKNOWN_STATUS)


@dataclass(frozen=True)
class Line:
    """Uma linha de dados de um CSV."""

    source_file: str  # só o nome do arquivo
    line_number: int  # o cabeçalho é a linha 1
    raw: str  # o texto da linha, sem o fim de linha
    fields: list[str]


@dataclass(frozen=True)
class Order:
    order_id: str
    customer_id: str
    order_date: date
    amount: Decimal
    status: str
    updated_at: datetime  # em UTC, sem fuso


@dataclass(frozen=True)
class Rejected:
    line: Line
    reason: str  # um de REASONS
