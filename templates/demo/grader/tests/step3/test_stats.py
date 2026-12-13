"""Etapa 3: estatísticas. As casas decimais da média vêm da variante."""


def test_min_max_mean(app, dataset, config):
    numbers = dataset.integers(5)
    response = app.stats(numbers)
    assert response.status == 200
    assert response.data["min"] == min(numbers)
    assert response.data["max"] == max(numbers)
    assert abs(response.data["mean"] - round(sum(numbers) / len(numbers), config.decimals)) < 1e-9


def test_rounds_mean(app, dataset, config):
    numbers = dataset.integers(6)
    # Soma não múltipla de 7: a média é uma dízima, e só arredondar a faz fechar em poucas casas.
    numbers.append(1 if (sum(numbers) + 1) % 7 else 2)
    response = app.stats(numbers)
    assert response.status == 200
    mean = response.data["mean"]
    assert round(mean, config.decimals) == mean
    assert abs(mean - round(sum(numbers) / len(numbers), config.decimals)) < 1e-9


def test_empty_list_is_rejected(app):
    assert app.stats([]).status == 400
