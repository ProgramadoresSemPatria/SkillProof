"""Gera as salas, as pessoas e o dia de uma execução a partir da seed da tentativa e do run id.

Ids de sala, nomes e datas mudam a cada run, então uma resposta fixa no código do candidato
não passa. A mesma seed e o mesmo run id sempre dão os mesmos dados.
"""

import hashlib
import random
from dataclasses import dataclass
from datetime import date, timedelta

ROOMS = 3
GUESTS = 6
_FIRST_DAY = date(2027, 1, 4)
_DAYS = 3 * 365

_CONSONANTS = "bdfglmnprstv"
_VOWELS = "aeiou"
_FIRST_NAMES = ("Ana", "Bruno", "Cecília", "Davi", "Érica", "Fábio", "Gisele", "Heitor", "Íris", "João")
_LAST_NAMES = ("Araújo", "Barbosa", "Conceição", "Dias", "Esteves", "Falcão", "Gonçalves", "Lima")


@dataclass(frozen=True)
class Room:
    id: str
    name: str


@dataclass(frozen=True)
class Dataset:
    rooms: tuple[Room, ...]
    guests: tuple[str, ...]
    day: date


def _rng(seed: str, run_id: str) -> random.Random:
    digest = hashlib.sha256(f"{seed}\x00{run_id}".encode()).digest()
    return random.Random(int.from_bytes(digest[:8], "big"))


def _word(rng: random.Random) -> str:
    return "".join(rng.choice(_CONSONANTS) + rng.choice(_VOWELS) for _ in range(3))


def generate(seed: str, run_id: str) -> Dataset:
    rng = _rng(seed, run_id)
    rooms: list[Room] = []
    while len(rooms) < ROOMS:
        word = _word(rng)
        room = Room(id=f"sala-{word}-{rng.randint(10, 99)}", name=f"Sala {word.capitalize()}")
        if all(room.id != other.id for other in rooms):
            rooms.append(room)
    guests: list[str] = []
    while len(guests) < GUESTS:
        guest = f"{rng.choice(_FIRST_NAMES)} {rng.choice(_LAST_NAMES)} {rng.randint(100, 999)}"
        if guest not in guests:
            guests.append(guest)
    day = _FIRST_DAY + timedelta(days=rng.randrange(_DAYS))
    return Dataset(rooms=tuple(rooms), guests=tuple(guests), day=day)
