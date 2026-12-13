"""Gera os valores de uma execução a partir da seed da tentativa e do run id.

Números e palavras mudam a cada run, então uma resposta fixa no código do candidato não passa.
A mesma seed e o mesmo run id sempre dão os mesmos valores.
"""

import random

_WORDS = (
    "casa", "mesa", "livro", "chave", "rio", "pedra", "nuvem", "fogo", "vento", "lago",
    "barco", "ponte", "folha", "areia", "trilha", "campo", "ilha", "vale", "monte", "praia",
)  # fmt: skip


class Dataset:
    def __init__(self, seed: str, run_id: str) -> None:
        self._random = random.Random(f"{seed}:{run_id}")

    def integer(self) -> int:
        return self._random.randint(-500, 500)

    def decimal(self) -> float:
        return round(self._random.uniform(-500, 500), 2)

    def integers(self, count: int) -> list[int]:
        return [self.integer() for _ in range(count)]

    def words(self, count: int) -> list[str]:
        """Palavras minúsculas, sem acento, sem repetir dentro da mesma lista."""
        return self._random.sample(_WORDS, count)

    def capitalize(self, word: str) -> str:
        """Maiúscula na primeira letra e em outra posição sorteada."""
        position = self._random.randrange(1, len(word))
        return word[0].upper() + word[1:position] + word[position].upper() + word[position + 1 :]

    def spaces(self, minimum: int = 1, maximum: int = 3) -> str:
        return " " * self._random.randint(minimum, maximum)


def generate(seed: str, run_id: str) -> Dataset:
    return Dataset(seed, run_id)
