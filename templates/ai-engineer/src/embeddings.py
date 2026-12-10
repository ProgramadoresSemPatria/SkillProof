"""Embedding determinístico por palavras, sem custo e sem rede (arquivo protegido).

Textos com palavras em comum ficam próximos. O vetor tem norma 1, então o produto escalar de
dois vetores é a similaridade de cosseno, de 0 a 1.
"""

import hashlib
import math
import re
import unicodedata

DIMENSIONS = 512
_STOPWORDS_TEXT = (
    "a o as os um uma de do da dos das em no na nos nas e ou que com por para se ao à "
    "é the of to and or in on is are what how"
)
STOPWORDS = frozenset(_STOPWORDS_TEXT.split())


def _words(text: str) -> list[str]:
    plain = unicodedata.normalize("NFKD", text.lower())
    plain = "".join(char for char in plain if not unicodedata.combining(char))
    return [word for word in re.findall(r"[a-z0-9]+", plain) if word not in STOPWORDS]


def embed(text: str) -> list[float]:
    vector = [0.0] * DIMENSIONS
    for word in _words(text):
        digest = hashlib.sha256(word.encode()).digest()
        vector[int.from_bytes(digest[:4], "big") % DIMENSIONS] += 1.0
    norm = math.sqrt(sum(value * value for value in vector))
    return [value / norm for value in vector] if norm else vector
