from datagen import generate

RUN_IDS = [str(17_000_000_000 + number) for number in range(200)]


def test_same_seed_and_run_give_the_same_values() -> None:
    first, second = generate("ab12-cd34", RUN_IDS[0]), generate("ab12-cd34", RUN_IDS[0])
    assert first.integers(5) == second.integers(5)
    assert first.words(3) == second.words(3)


def test_values_change_between_runs() -> None:
    values = {tuple(generate("ab12-cd34", run).integers(5)) for run in RUN_IDS}
    assert len(values) > 190


def test_words_are_lowercase_unique_and_plain() -> None:
    for run in RUN_IDS:
        words = generate("ab12-cd34", run).words(3)
        assert len(set(words)) == 3
        assert all(word.isascii() and word.isalpha() and word.islower() for word in words)


def test_capitalize_changes_only_the_case() -> None:
    data = generate("ab12-cd34", RUN_IDS[0])
    for word in data.words(3):
        shouted = data.capitalize(word)
        assert shouted != word
        assert shouted.lower() == word
