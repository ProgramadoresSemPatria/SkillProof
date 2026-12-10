"""Etapa 3: recusa e nova tentativa.

Cada teste também confere uma resposta normal: recusar sempre não passa.
"""

import pytest

from datagen import Dataset, Question
from harness import App, Config, FakeLLM, model_reply, model_text

INVALID = "isto não é um JSON"


@pytest.fixture
def question(app: App, dataset: Dataset) -> Question:
    app.index(dataset.documents)
    return dataset.questions[0]


def assert_answers(app: App, llm: FakeLLM, config: Config, question: Question) -> None:
    text = model_text()
    llm.script(model_reply(config, text, [question.document_id]))
    data = app.answer(question.text)
    assert data["refused"] is False and data[config.answer_field] == text


def assert_refused(data: dict, config: Config) -> None:
    assert data == {
        config.answer_field: config.refusal_message,
        config.citations_field: [],
        "refused": True,
    }


def test_refuses_below_threshold(
    app: App, llm: FakeLLM, config: Config, dataset: Dataset, question: Question
) -> None:
    assert_answers(app, llm, config, question)
    llm.script(model_reply(config, model_text(), [question.document_id]))
    data = app.answer(dataset.off_topic[0])
    assert data["refused"] is True and data[config.citations_field] == []
    assert llm.calls == [], "sem trecho relevante, o modelo não deve ser chamado"


def test_retries_invalid_json(app: App, llm: FakeLLM, config: Config, question: Question) -> None:
    text = model_text()
    llm.script(INVALID, model_reply(config, text, [question.document_id]))
    data = app.answer(question.text)
    assert data["refused"] is False and data[config.answer_field] == text
    assert len(llm.calls) == 2


def test_retry_limit(app: App, llm: FakeLLM, config: Config, question: Question) -> None:
    llm.script(INVALID)
    data = app.answer(question.text)
    assert len(llm.calls) == config.max_attempts
    assert_refused(data, config)


def test_refusal_message(
    app: App, llm: FakeLLM, config: Config, dataset: Dataset, question: Question
) -> None:
    assert_answers(app, llm, config, question)
    assert_refused(app.answer(dataset.off_topic[0]), config)


def test_seed_refusal_cases(app: App, llm: FakeLLM, config: Config, other_dataset: Dataset) -> None:
    app.index(other_dataset.documents)
    for question in other_dataset.questions:
        assert_answers(app, llm, config, question)
    llm.script(INVALID)
    for question in other_dataset.off_topic:
        assert_refused(app.answer(question), config)
    assert llm.calls == []
