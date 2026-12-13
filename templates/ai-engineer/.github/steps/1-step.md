## Etapa 1: Busca nos documentos

Você tem 1 hora para fazer as 3 etapas, na ordem. Cada etapa só aceita mudanças
nos arquivos listados nela. Um envio que toque outro arquivo é recusado. Depois
de cada push, use "Enviar etapa N" na plataforma.

Os valores desta variante também estão em `skillproof.config.json`. Leia-os de
lá (`src/config.py`), não os fixe no código: os testes geram dados novos a cada
execução.

### O que fazer nesta etapa

Implemente `VectorIndex` em `src/index.py` e `retrieve()` em `src/retriever.py`.

- Gere os vetores com `embed()` de `src/embeddings.py`.
- Devolva no máximo **{{topK}}** trechos, do maior score para o menor.
- Descarte trechos com score abaixo de **{{minScore}}**.

Arquivos permitidos: `src/retriever.py`, `src/index.py`, `tests/test_mine_*.py`

### Como rodar

```bash
docker build -f Dockerfile.app -t assistente .
docker run --rm -p 8000:8000 assistente
```

Sem a variável `LLM_URL`, o serviço usa um modelo falso local, sem custo.
