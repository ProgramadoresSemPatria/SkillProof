"""Etapa 2: resposta com citações. Só faz perguntas com base nos documentos.

Quem está na etapa 2 ainda não pode editar src/guard.py, então nada aqui pede recusa nem nova
tentativa.
"""

import pytest

from datagen import Dataset, Question
from harness import App, Config, FakeLLM, model_reply, model_text


@pytest.fixture
def question(app: App, dataset: Dataset) -> Question:
    app.index(dataset.documents)
    return dataset.questions[0]


def answered(app: App, llm: FakeLLM, config: Config, question: Question) -> tuple[str, dict]:
    text = model_text()
    llm.script(model_reply(config, text, [question.document_id]))
    return text, app.answer(question.text)


def assert_not_delivered(app: App, question: Question, reply: str, llm: FakeLLM) -> None:
    """Saída inválida do modelo: o app pode falhar ou recusar, mas não entregar como resposta."""
    llm.script(reply)
    response = app.request("/answer", {"question": question.text})
    assert llm.calls, "o modelo não foi chamado"
    assert response.status != 200 or response.data.get("refused") is True, response.data


def test_cites_existing_chunk(
    app: App, llm: FakeLLM, config: Config, dataset: Dataset, question: Question
) -> None:
    _, data = answered(app, llm, config, question)
    assert data[config.citations_field] == [question.document_id]
    document = next(d for d in dataset.documents if d.id == question.document_id)
    assert f"[{document.id}]" in llm.calls[0].prompt
    assert document.text in llm.calls[0].prompt


def test_schema_valid(app: App, llm: FakeLLM, config: Config, question: Question) -> None:
    text, data = answered(app, llm, config, question)
    assert data == {
        config.answer_field: text,
        config.citations_field: [question.document_id],
        "refused": False,
    }


def test_answer_language(app: App, llm: FakeLLM, config: Config, dataset: Dataset) -> None:
    app.index(dataset.documents)
    for question in dataset.questions:
        text, data = answered(app, llm, config, question)
        assert data[config.answer_field] == text


def test_no_uncited_claims(app: App, llm: FakeLLM, config: Config, question: Question) -> None:
    answered(app, llm, config, question)
    for citations in (["pol-inexistente"], []):
        reply = model_reply(config, model_text(), citations)
        assert_not_delivered(app, question, reply, llm)


def test_multi_chunk_citation(app: App, llm: FakeLLM, config: Config, dataset: Dataset) -> None:
    app.index(dataset.documents)
    first, second = dataset.questions[:2]
    # Os nomes dos dois planos são a última palavra de cada pergunta.
    names = [question.text.rstrip("?").split()[-1] for question in (first, second)]
    ids = [first.document_id, second.document_id]
    llm.script(model_reply(config, model_text(), ids))
    data = app.answer(f"Qual o prazo de reembolso do plano {names[0]} e do plano {names[1]}?")
    assert data[config.citations_field] == ids
    assert all(f"[{id_}]" in llm.calls[0].prompt for id_ in ids)


def test_seed_fields(app: App, llm: FakeLLM, config: Config, question: Question) -> None:
    answered(app, llm, config, question)
    prompt = llm.calls[0].prompt
    assert config.answer_field in prompt and config.citations_field in prompt
    wrong = (
        f'{{"{config.answer_field}_x": "texto", '
        f'"{config.citations_field}_x": ["{question.document_id}"]}}'
    )
    assert_not_delivered(app, question, wrong, llm)


def test_max_tokens(app: App, llm: FakeLLM, config: Config, question: Question) -> None:
    answered(app, llm, config, question)
    assert [call.max_tokens for call in llm.calls] == [config.max_output_tokens]
