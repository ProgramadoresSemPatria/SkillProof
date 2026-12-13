"""Etapa 1: soma."""


def test_adds_integers(app, dataset):
    for _ in range(3):
        a, b = abs(dataset.integer()), abs(dataset.integer())
        assert app.add(a, b) == a + b


def test_adds_negatives(app, dataset):
    a, b = -abs(dataset.integer()) - 1, abs(dataset.integer())
    assert app.add(a, b) == a + b
    assert app.add(a, -b) == a - b


def test_adds_decimals(app, dataset):
    a, b = dataset.decimal(), dataset.decimal()
    assert abs(app.add(a, b) - (a + b)) < 1e-9
