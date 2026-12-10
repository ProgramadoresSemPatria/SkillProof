"""Gera o corpus e as perguntas de uma execução a partir da seed da tentativa e do run id.

Planos, ids, prazos e percentuais mudam a cada run, então uma resposta fixa no código do
candidato não passa. A mesma seed e o mesmo run id sempre dão os mesmos dados.

O embedding do template tem poucas posições, então duas palavras podem colidir e dar
semelhança onde não há. Os nomes sorteados que colidem são descartados.
"""

import hashlib
import json
import random
import re
import unicodedata
from dataclasses import dataclass

DOCUMENTS = 8  # mais que o topK, para que devolver tudo não passe
QUESTIONS = 4
OFF_TOPIC = 3
# Igual a DIMENSIONS em src/embeddings.py. O grader não importa nada do repositório do candidato.
_EMBEDDING_DIMENSIONS = 512

_CONSONANTS = "bdfglmnprstv"
_VOWELS = "aeiou"
_CHANNELS = ("cartão de crédito", "pix", "boleto", "saldo da conta", "transferência bancária")
_DOCUMENT_TEMPLATE = (
    "Plano {name}. O reembolso do plano {name} pode ser pedido em até {days} dias depois da "
    "compra. Devolvemos {percent}% do valor pago, por {channel}."
)
# Cada pergunta repete "reembolso" e "plano", presentes em todos os documentos, e o nome do
# plano, presente só no documento certo.
_QUESTION_TEMPLATES = (
    "Qual o prazo de reembolso do plano {name}?",
    "Quanto devolvem no reembolso do plano {name}?",
    "Como funciona o reembolso do plano {name}?",
)
# Nenhuma palavra aqui pode aparecer nos documentos nem colidir com as deles.
_OFF_TOPIC_TEMPLATES = (
    "Qual a altura do monte {name}?",
    "Quem pintou o quadro {name}?",
    "Qual a população da vila {name}?",
    "Quem escreveu o romance {name}?",
    "Quando estreia o filme {name}?",
)


@dataclass(frozen=True)
class Document:
    id: str
    text: str


@dataclass(frozen=True)
class Question:
    text: str
    document_id: str


@dataclass(frozen=True)
class Dataset:
    documents: tuple[Document, ...]
    questions: tuple[Question, ...]
    off_topic: tuple[str, ...]


def _rng(seed: str, run_id: str) -> random.Random:
    # json.dumps separa os dois valores sem ambiguidade; hash() mudaria a cada processo.
    digest = hashlib.sha256(json.dumps([seed, run_id]).encode()).digest()
    return random.Random(int.from_bytes(digest, "big"))


def _buckets(text: str) -> set[int]:
    plain = unicodedata.normalize("NFKD", text.lower())
    plain = "".join(char for char in plain if not unicodedata.combining(char))
    return {
        int.from_bytes(hashlib.sha256(word.encode()).digest()[:4], "big") % _EMBEDDING_DIMENSIONS
        for word in re.findall(r"[a-z0-9]+", plain)
    }


def _fixed_buckets() -> set[int]:
    """Posições das palavras que não são nomes: textos fixos, canais e números."""
    templates = (_DOCUMENT_TEMPLATE, *_QUESTION_TEMPLATES, *_OFF_TOPIC_TEMPLATES)
    words = [re.sub(r"\{\w+\}", " ", template) for template in templates]
    numbers = [str(number) for number in range(101)]
    return _buckets(" ".join([*words, *_CHANNELS, *numbers]))


def _name(rng: random.Random, taken: set[int]) -> str:
    while True:
        name = "".join(rng.choice(_CONSONANTS) + rng.choice(_VOWELS) for _ in range(3)).title()
        bucket = _buckets(name)
        if not bucket & taken:
            taken |= bucket
            return name


def generate(seed: str, run_id: str) -> Dataset:
    rng = _rng(seed, run_id)
    taken = _fixed_buckets()
    plans: list[tuple[str, Document]] = []
    for _ in range(DOCUMENTS):
        name = _name(rng, taken)
        text = _DOCUMENT_TEMPLATE.format(
            name=name,
            days=rng.randint(5, 45),
            percent=rng.randrange(50, 101, 5),
            channel=rng.choice(_CHANNELS),
        )
        plans.append((name, Document(id=f"pol-{rng.getrandbits(32):08x}", text=text)))

    questions = tuple(
        Question(text=rng.choice(_QUESTION_TEMPLATES).format(name=name), document_id=document.id)
        for name, document in rng.sample(plans, QUESTIONS)
    )
    off_topic = tuple(
        template.format(name=_name(rng, taken))
        for template in rng.sample(_OFF_TOPIC_TEMPLATES, OFF_TOPIC)
    )
    return Dataset(
        documents=tuple(document for _, document in plans),
        questions=questions,
        off_topic=off_topic,
    )
