## Etapa 2: Slug

### 🎯 O que fazer nesta etapa

Implemente `slugify(text, separator)` em `src/slug.py`.

- Passe o texto para minúsculas.
- Tire os espaços do começo e do fim.
- Troque cada sequência de espaços por **`{{separator}}`**.
- O separador vem de `skillproof.config.json` (`src/config.py` já o lê): os
  testes usam o valor da sua variante.

> 📁 **Arquivos permitidos:** `src/slug.py`, `tests/test_mine_*.py`
