"""Etapa 1: ler o CSV e converter cada linha num pedido tipado."""

import csv
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path

from src.config import Config
from src.models import Line, Order


def read_lines(path: Path, config: Config) -> list[Line]:
    """As linhas de dados do arquivo, sem o cabeçalho, com o número da linha no arquivo."""
    text = path.read_text(encoding="utf-8")
    lines = []
    for number, raw in enumerate(text.split("\n"), start=1):
        raw = raw.removesuffix("\r")
        if number == 1 or not raw.strip():
            continue
        fields = next(csv.reader([raw], delimiter=config.delimiter))
        lines.append(Line(source_file=path.name, line_number=number, raw=raw, fields=fields))
    return lines


def parse_date(text: str, config: Config):
    return datetime.strptime(text.strip(), config.date_pattern).date()


def parse_amount(text: str, config: Config) -> Decimal:
    return Decimal(text.strip().replace(config.decimal_separator, "."))


def parse_timestamp(text: str) -> datetime:
    moment = datetime.fromisoformat(text.strip().replace("Z", "+00:00"))
    if moment.tzinfo is not None:
        moment = moment.astimezone(UTC).replace(tzinfo=None)
    return moment


def parse_order(line: Line, config: Config) -> Order:
    """O pedido da linha: campos sem espaços nas pontas, data e valor no formato da variante."""
    order_id, customer_id, order_date, amount, status, updated_at = (f.strip() for f in line.fields)
    return Order(
        order_id=order_id,
        customer_id=customer_id,
        order_date=parse_date(order_date, config),
        amount=parse_amount(amount, config),
        status=status.lower(),
        updated_at=parse_timestamp(updated_at),
    )
