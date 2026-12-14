## Etapa 1: Soma

Esta é a versão de demonstração do desafio: não há limite de tempo. Faça as 3
etapas, na ordem. Cada etapa só aceita mudanças nos arquivos listados nela. Um
envio que toque outro arquivo é recusado. Depois de cada push, use "Enviar etapa
N" na plataforma. A issue de cada etapa, deste repositório, mostra o
resultado dos testes a cada push e, quando a etapa passa, a da próxima abre, mas
elas são só um guia: a nota vem da plataforma.

Os valores desta variante também estão em `skillproof.config.json`. Leia-os de
lá (`src/config.py`), não os fixe no código: os testes geram dados novos a cada
execução.

### O que fazer nesta etapa

Implemente `add(a, b)` em `src/add.py`.

- Receba dois números (inteiros ou decimais, positivos ou negativos).
- Devolva a soma deles.
- A rota `POST /add` já está pronta: ela chama a sua função.

Arquivos permitidos: `src/add.py`, `tests/test_mine_*.py`

### Como rodar

```bash
docker build -f Dockerfile.app -t utilidades .
docker run --rm -p 8000:8000 utilidades
```

Uma etapa não implementada responde 501 `{"error":"NOT_IMPLEMENTED"}`.
