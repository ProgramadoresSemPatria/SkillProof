"""Gera os CSVs de uma execução a partir da seed da tentativa, do run id e do formato da variante.

Ids, nomes de arquivo, datas e valores mudam a cada run, então uma resposta fixa no código do
candidato não passa. A mesma seed, o mesmo run id e o mesmo formato sempre dão os mesmos dados.

Cada linha gerada já sabe o que deve acontecer com ela: o pedido que entra no banco ou o motivo
da recusa. Os testes comparam o banco com isso, sem reimplementar o ETL.
"""

import hashlib
import random
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from decimal import Decimal

COLUMNS = ("order_id", "customer_id", "order_date", "amount", "status", "updated_at")
MISSING_FIELD = "MISSING_FIELD"
INVALID_DATE = "INVALID_DATE"
INVALID_AMOUNT = "INVALID_AMOUNT"
UNKNOWN_STATUS = "UNKNOWN_STATUS"

DATE_PATTERNS = {
    "YYYY-MM-DD": "%Y-%m-%d",
    "DD/MM/YYYY": "%d/%m/%Y",
    "MM/DD/YYYY": "%m/%d/%Y",
    "DD.MM.YYYY": "%d.%m.%Y",
}

_FIRST_DAY = date(2027, 1, 4)
_DAYS = 3 * 365
_CONSONANTS = "bdfglmnprstv"
_VOWELS = "aeiou"
_OTHER_STATUSES = ("refunded", "estornado", "lost", "extraviado", "onhold", "devolvido")


@dataclass(frozen=True)
class Format:
    delimiter: str
    decimal: str
    date_format: str
    statuses: tuple[str, ...]


@dataclass(frozen=True)
class Order:
    order_id: str
    customer_id: str
    order_date: date
    amount: Decimal
    status: str
    updated_at: datetime  # UTC, sem fuso, como na tabela


@dataclass(frozen=True)
class Row:
    text: str  # a linha, sem o fim de linha
    order: Order | None = None  # o pedido, quando a linha é válida
    reason: str | None = None  # o motivo da recusa, quando não é
    precedence: bool = False  # linha com mais de um problema: vale o primeiro da ordem


@dataclass(frozen=True)
class CsvFile:
    name: str
    header: str
    rows: tuple[Row, ...]
    newline: str = "\n"

    def content(self) -> str:
        return "".join(line + self.newline for line in (self.header, *(row.text for row in self.rows)))


@dataclass(frozen=True)
class Scenario:
    name: str
    batches: dict[str, tuple[CsvFile, ...]]  # arquivos de cada lote, em ordem de nome
    runs: tuple[str, ...]  # os lotes na ordem em que o ETL roda
    groups: dict[str, tuple[str, ...]] = field(default_factory=dict)  # ids por papel no cenário


@dataclass(frozen=True)
class Dataset:
    scenarios: dict[str, Scenario]


def _rng(seed: str, run_id: str) -> random.Random:
    digest = hashlib.sha256(f"{seed}\x00{run_id}".encode()).digest()
    return random.Random(int.from_bytes(digest[:8], "big"))


class _Generator:
    def __init__(self, rng: random.Random, fmt: Format) -> None:
        self.rng = rng
        self.fmt = fmt
        self.prefix = self.word()
        self.next_id = rng.randint(1000, 8000)
        self.customers = [f"c-{self.word()}-{rng.randint(100, 999)}" for _ in range(8)]
        self.first_day = _FIRST_DAY + timedelta(days=rng.randrange(_DAYS))
        self.header = fmt.delimiter.join(COLUMNS)

    def word(self) -> str:
        return "".join(self.rng.choice(_CONSONANTS) + self.rng.choice(_VOWELS) for _ in range(3))

    def file_name(self, label: str) -> str:
        return f"pedidos_{self.prefix}_{label}.csv"

    # Valores e texto -------------------------------------------------------------------------

    def order(self, order_id: str | None = None, after: datetime | None = None) -> Order:
        rng = self.rng
        if order_id is None:
            order_id = f"p-{self.prefix}-{self.next_id}"
            self.next_id += rng.randint(1, 9)
        order_date = self.first_day + timedelta(days=rng.randrange(60))
        kind = rng.randrange(3)
        if kind == 0:
            amount = Decimal(rng.randint(1, 999))
        elif kind == 1:
            amount = Decimal(rng.randint(10, 99_999)).scaleb(-1)
        else:
            amount = Decimal(rng.randint(100, 9_999_999)).scaleb(-2)
        base = after or datetime(order_date.year, order_date.month, order_date.day)
        updated_at = base + timedelta(
            hours=rng.randint(1, 72), minutes=rng.randrange(60), seconds=rng.randrange(60)
        )
        return Order(
            order_id,
            rng.choice(self.customers),
            order_date,
            amount,
            rng.choice(self.fmt.statuses),
            updated_at,
        )

    def older(self, order: Order) -> Order:
        """Outra versão do pedido, com `updated_at` anterior ao dele."""
        newer = self.order(order.order_id)
        return Order(
            order.order_id,
            newer.customer_id,
            newer.order_date,
            newer.amount,
            newer.status,
            order.updated_at - timedelta(hours=self.rng.randint(1, 48), seconds=self.rng.randint(1, 59)),
        )

    def date_text(self, value: date) -> str:
        return value.strftime(DATE_PATTERNS[self.fmt.date_format])

    def amount_text(self, value: Decimal) -> str:
        return str(value).replace(".", self.fmt.decimal)

    def status_text(self, status: str) -> str:
        return self.rng.choice((status, status.upper(), status.capitalize()))

    def pad(self, text: str) -> str:
        roll = self.rng.random()
        if roll < 0.15:
            return f" {text}"
        if roll < 0.3:
            return f"{text}  "
        return text

    def fields(self, order: Order) -> list[str]:
        return [
            order.order_id,
            order.customer_id,
            self.date_text(order.order_date),
            self.amount_text(order.amount),
            self.status_text(order.status),
            order.updated_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
        ]

    def text(self, fields: list[str]) -> str:
        return self.fmt.delimiter.join(self.pad(value) for value in fields)

    def valid(self, order: Order | None = None) -> Row:
        order = order or self.order()
        return Row(self.text(self.fields(order)), order=order)

    # Linhas inválidas -----------------------------------------------------------------------

    def bad_date(self) -> str:
        """Uma data que não existe ou que está em outro formato que o da variante."""
        year = self.first_day.year
        options = [
            DATE_PATTERNS[self.fmt.date_format]
            .replace("%Y", str(year))
            .replace("%m", "02")
            .replace("%d", "30"),
            "sem data",
        ]
        day = date(year, self.rng.randint(1, 12), self.rng.randint(13, 28))
        other = "DD/MM/YYYY" if self.fmt.date_format == "YYYY-MM-DD" else "YYYY-MM-DD"
        options.append(day.strftime(DATE_PATTERNS[other]))
        return self.rng.choice(options)

    def missing(self) -> Row:
        fields = self.fields(self.order())
        if self.rng.random() < 0.25:
            fields.pop()
        else:
            fields[self.rng.randrange(len(fields))] = self.rng.choice(("", "   "))
        return Row(self.fmt.delimiter.join(fields), reason=MISSING_FIELD)

    def invalid_date(self) -> Row:
        fields = self.fields(self.order())
        if self.rng.random() < 0.7:
            fields[2] = self.bad_date()
        else:
            fields[5] = self.rng.choice((f"{self.first_day.year}-02-30T10:00:00Z", "ontem"))
        return Row(self.text(fields), reason=INVALID_DATE)

    def invalid_amount(self) -> Row:
        fields = self.fields(self.order())
        sep = self.fmt.decimal
        fields[3] = self.rng.choice(("abc", f"-{fields[3]}", f"0{sep}00", "0", f"1{sep}2{sep}3"))
        return Row(self.text(fields), reason=INVALID_AMOUNT)

    def unknown_status(self) -> Row:
        fields = self.fields(self.order())
        others = [s for s in _OTHER_STATUSES if s not in self.fmt.statuses]
        fields[4] = self.rng.choice([*others, f"x{self.word()}"])
        return Row(self.text(fields), reason=UNKNOWN_STATUS)

    def precedence(self) -> list[Row]:
        """Linhas com dois problemas: vale o primeiro na ordem da etapa 2."""
        sep = self.fmt.decimal
        rows = []
        fields = self.fields(self.order())
        fields[1], fields[3] = "", "abc"
        rows.append(Row(self.text(fields), reason=MISSING_FIELD, precedence=True))
        fields = self.fields(self.order())
        fields[2], fields[4] = self.bad_date(), f"x{self.word()}"
        rows.append(Row(self.text(fields), reason=INVALID_DATE, precedence=True))
        fields = self.fields(self.order())
        fields[3], fields[4] = f"-1{sep}50", f"x{self.word()}"
        rows.append(Row(self.text(fields), reason=INVALID_AMOUNT, precedence=True))
        return rows

    def invalid_mix(self) -> list[Row]:
        rows = [self.missing() for _ in range(3)]
        rows += [self.invalid_date() for _ in range(4)]
        rows += [self.invalid_amount() for _ in range(4)]
        rows += [self.unknown_status() for _ in range(2)]
        return rows + self.precedence()

    def csv(self, label: str, rows: list[Row], newline: str = "\n") -> CsvFile:
        return CsvFile(self.file_name(label), self.header, tuple(rows), newline)

    # Cenários --------------------------------------------------------------------------------

    def step1(self) -> Scenario:
        first = [self.valid() for _ in range(self.rng.randint(6, 9))]
        second = [self.valid() for _ in range(self.rng.randint(5, 8))]
        files = (self.csv("1", first), self.csv("2", second, "\r\n"), self.csv("3", []))
        return Scenario("step1", {"lote-1": files}, ("lote-1",))

    def step2(self) -> Scenario:
        mixed = [self.valid() for _ in range(8)] + self.invalid_mix()
        self.rng.shuffle(mixed)
        only_bad = [self.missing(), self.invalid_amount(), self.unknown_status()]
        files = (self.csv("1", mixed), self.csv("2", only_bad), self.csv("3", []))
        return Scenario("step2", {"lote-1": files}, ("lote-1",))

    def step3_rerun(self) -> Scenario:
        rows = [self.valid() for _ in range(6)] + [self.missing(), self.invalid_date(), self.unknown_status()]
        self.rng.shuffle(rows)
        return Scenario("step3-rerun", {"lote-1": (self.csv("1", rows),)}, ("lote-1", "lote-1"))

    def step3_updates(self) -> Scenario:
        first = [self.order() for _ in range(8)]
        newer = first[0:2] + first[4:5]
        stale, unchanged = first[2:4], first[5:8]

        def update(order: Order) -> Order:
            return self.order(order.order_id, after=order.updated_at)

        new = [self.order() for _ in range(3)]
        dup_later = [self.order() for _ in range(2)]
        dup_earlier = [self.older(order) for order in dup_later]
        twice = update(first[1])  # o pedido atualizado duas vezes no mesmo lote

        part_a = [
            update(first[0]),
            update(twice),
            twice,
            self.older(stale[0]),
            self.older(stale[1]),
            new[0],
            dup_later[0],
            new[1],
            dup_earlier[0],
            dup_later[1],
        ]
        part_b = [dup_earlier[1], new[2], update(first[4])]
        return Scenario(
            "step3-updates",
            {
                "lote-1": (self.csv("1", [self.valid(o) for o in first]),),
                "lote-2": (
                    self.csv("2a", [self.valid(o) for o in part_a]),
                    self.csv("2b", [self.valid(o) for o in part_b]),
                ),
            },
            ("lote-1", "lote-2", "lote-1"),
            {
                "newer": tuple(o.order_id for o in newer),
                "stale": tuple(o.order_id for o in stale),
                "unchanged": tuple(o.order_id for o in unchanged),
                "new": tuple(o.order_id for o in new),
                "duplicates": tuple(o.order_id for o in dup_later),
            },
        )


def generate(seed: str, run_id: str, fmt: Format) -> Dataset:
    gen = _Generator(_rng(seed, run_id), fmt)
    scenarios = (gen.step1(), gen.step2(), gen.step3_rerun(), gen.step3_updates())
    return Dataset({scenario.name: scenario for scenario in scenarios})


def expected_orders(scenario: Scenario) -> dict[str, Order]:
    """O estado da tabela `orders` depois de todas as execuções, pelas regras do STEPS.md."""
    orders: dict[str, Order] = {}
    for batch in scenario.runs:
        for csv_file in scenario.batches[batch]:
            for row in csv_file.rows:
                if row.order is None:
                    continue
                current = orders.get(row.order.order_id)
                if current is None or row.order.updated_at > current.updated_at:
                    orders[row.order.order_id] = row.order
    return orders


def expected_rejected(scenario: Scenario) -> dict[tuple[str, int], tuple[str, str]]:
    """(arquivo, linha) → (motivo, texto da linha) de cada linha recusada."""
    rejected = {}
    for batch in scenario.runs:
        for csv_file in scenario.batches[batch]:
            for number, row in enumerate(csv_file.rows, start=2):
                if row.reason is not None:
                    rejected[(csv_file.name, number)] = (row.reason, row.text)
    return rejected


def expected_report(scenario: Scenario) -> dict[str, tuple[int, int, int]]:
    """arquivo → (linhas lidas, carregadas, recusadas)."""
    report = {}
    for batch in scenario.runs:
        for csv_file in scenario.batches[batch]:
            bad = sum(row.reason is not None for row in csv_file.rows)
            report[csv_file.name] = (len(csv_file.rows), len(csv_file.rows) - bad, bad)
    return report
