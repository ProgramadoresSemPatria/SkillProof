import os
import subprocess
import sys
from pathlib import Path

from src.embeddings import embed

from datagen import Dataset, generate

GRADER_DIR = Path(__file__).resolve().parents[1]
RUN_IDS = [str(17_000_000_000 + number) for number in range(500)]


def similarity(left: str, right: str) -> float:
    return sum(a * b for a, b in zip(embed(left), embed(right), strict=True))


def texts(dataset: Dataset) -> set[str]:
    return {document.text for document in dataset.documents}


def test_same_seed_and_run_id_give_the_same_data() -> None:
    assert generate("seed-1", "100") == generate("seed-1", "100")


def test_same_data_in_another_process() -> None:
    code = "from datagen import generate; print(generate('seed-1', '100'))"
    outputs = {
        subprocess.run(
            [sys.executable, "-c", code],
            cwd=GRADER_DIR,
            env={**os.environ, "PYTHONHASHSEED": hash_seed},
            capture_output=True,
            check=True,
            text=True,
        ).stdout
        for hash_seed in ("1", "2")
    }
    assert outputs == {f"{generate('seed-1', '100')}\n"}


def test_another_run_id_gives_other_data() -> None:
    first, second = generate("seed-1", "100"), generate("seed-1", "101")
    assert not texts(first) & texts(second)
    assert {d.id for d in first.documents} != {d.id for d in second.documents}
    assert {q.text for q in first.questions} != {q.text for q in second.questions}


def test_another_seed_gives_other_data() -> None:
    assert not texts(generate("seed-1", "100")) & texts(generate("seed-2", "100"))


def test_seed_and_run_id_do_not_run_together() -> None:
    assert generate("a:b", "c") != generate("a", "b:c")


def test_questions_point_to_distinct_existing_documents() -> None:
    dataset = generate("seed-1", "100")
    ids = [document.id for document in dataset.documents]
    asked = [question.document_id for question in dataset.questions]
    assert len(set(ids)) == len(ids)
    assert len(set(asked)) == len(asked) >= 3
    assert set(asked) <= set(ids)
    assert len(ids) > 4  # mais documentos que o topK: devolver tudo não passa


def test_the_right_document_ranks_first_with_the_template_embedding() -> None:
    for run_id in RUN_IDS:
        dataset = generate("seed-1", run_id)
        for question in dataset.questions:
            scores = {d.id: similarity(question.text, d.text) for d in dataset.documents}
            best = scores.pop(question.document_id)
            assert best >= 0.35, (run_id, question.text, best)
            assert best - max(scores.values()) >= 0.1, (run_id, question.text)


def test_off_topic_questions_match_no_document() -> None:
    for run_id in RUN_IDS:
        dataset = generate("seed-1", run_id)
        assert dataset.off_topic
        for question in dataset.off_topic:
            for document in dataset.documents:
                assert similarity(question, document.text) == 0, (run_id, question)
