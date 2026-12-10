"""Etapa 1: a busca. Usa só /index e /retrieve."""

from datagen import Dataset
from harness import App, Config

# Palavras presentes em todos os documentos.
BROAD_QUERY = "reembolso do plano"


def test_retrieves_top_k(app: App, config: Config, dataset: Dataset) -> None:
    app.index(dataset.documents)
    chunks = app.retrieve(BROAD_QUERY)
    assert len(chunks) == min(config.top_k, len(dataset.documents))


def test_filters_by_threshold(app: App, config: Config, dataset: Dataset) -> None:
    app.index(dataset.documents)
    chunks = app.retrieve(dataset.questions[0].text)
    assert chunks
    assert all(chunk["score"] >= config.min_score for chunk in chunks)
    for question in dataset.off_topic:
        assert app.retrieve(question) == [], question


def test_empty_index(app: App, dataset: Dataset) -> None:
    app.index(dataset.documents)
    assert app.retrieve(BROAD_QUERY)
    app.index(())
    assert app.retrieve(BROAD_QUERY) == []


def test_seed_documents(app: App, other_dataset: Dataset) -> None:
    app.index(other_dataset.documents)
    for question in other_dataset.questions:
        chunks = app.retrieve(question.text)
        assert chunks and chunks[0]["id"] == question.document_id, question.text


def test_ranking_order(app: App, dataset: Dataset) -> None:
    app.index(dataset.documents)
    for question in dataset.questions:
        chunks = app.retrieve(question.text)
        assert chunks and chunks[0]["id"] == question.document_id, question.text
        scores = [chunk["score"] for chunk in chunks]
        assert scores == sorted(scores, reverse=True)


def test_chunk_ids(app: App, dataset: Dataset, other_dataset: Dataset) -> None:
    for corpus in (dataset, other_dataset):
        app.index(corpus.documents)
        texts = {document.id: document.text for document in corpus.documents}
        chunks = app.retrieve(corpus.questions[0].text)
        assert chunks
        assert len({chunk["id"] for chunk in chunks}) == len(chunks)
        for chunk in chunks:
            assert texts.get(chunk["id"]) == chunk["text"]
