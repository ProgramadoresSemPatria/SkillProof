"""Etapa 2: slug. O separador vem da variante, em skillproof.config.json."""


def test_lowercases(app, dataset):
    word = dataset.words(1)[0]
    assert app.slugify(dataset.capitalize(word)) == word


def test_replaces_spaces_with_separator(app, dataset, config):
    words = dataset.words(3)
    assert app.slugify(" ".join(words)) == config.separator.join(words)


def test_trims_and_collapses_spaces(app, dataset, config):
    words = dataset.words(3)
    text = dataset.spaces() + dataset.spaces(2, 4).join(words) + dataset.spaces()
    assert app.slugify(text) == config.separator.join(words)
