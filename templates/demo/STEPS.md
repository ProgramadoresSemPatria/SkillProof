# API de utilidades

Variante `{{variant}}` · seed `{{seed}}`

Esta é a versão de demonstração do desafio: não há limite de tempo. Faça as 3
etapas, na ordem. Cada etapa só aceita mudanças nos arquivos listados nela. Um
envio que toque outro arquivo é recusado. Depois de cada push, use "Enviar etapa
N" na plataforma. A issue **Desafio SkillProof**, deste repositório, mostra o
resultado dos testes a cada push e libera o texto da próxima etapa, mas é só um
guia: a nota vem da plataforma.

Os valores desta variante também estão em `skillproof.config.json`. Leia-os de
lá (`src/config.py`), não os fixe no código: os testes geram dados novos a cada
execução.

## Etapa 1: Soma

Implemente `add(a, b)` em `src/add.py`.

- Receba dois números (inteiros ou decimais, positivos ou negativos).
- Devolva a soma deles.
- A rota `POST /add` já está pronta: ela chama a sua função.

Arquivos permitidos: `src/add.py`, `tests/test_mine_*.py`

## Etapa 2: Slug

Implemente `slugify(text, separator)` em `src/slug.py`.

- Passe o texto para minúsculas.
- Tire os espaços do começo e do fim.
- Troque cada sequência de espaços por **`{{separator}}`**.
- O separador vem de `skillproof.config.json` (`src/config.py` já o lê): os
  testes usam o valor da sua variante.

Arquivos permitidos: `src/slug.py`, `tests/test_mine_*.py`

## Etapa 3: Estatísticas

Implemente `stats(numbers, decimals)` em `src/stats.py`.

- Devolva o mínimo (`min`), o máximo (`max`) e a média (`mean`) da lista.
- Arredonde a média para **{{decimals}}** casa(s) decimal(is).
- Para uma lista vazia, levante `ValueError`: a rota responde 400.

Arquivos permitidos: `src/stats.py`, `tests/test_mine_*.py`

## Como rodar

```bash
docker build -f Dockerfile.app -t utilidades .
docker run --rm -p 8000:8000 utilidades
```

Uma etapa não implementada responde 501 `{"error":"NOT_IMPLEMENTED"}`.
