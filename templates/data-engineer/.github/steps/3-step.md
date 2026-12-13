## Etapa 3: Reprocessamento sem duplicar

Implemente a gravação em `src/merge.py` e use em `src/pipeline.py`. A plataforma
roda o mesmo lote mais de uma vez e lotes novos no mesmo banco:

- Rodar de novo um lote já carregado não muda nada: nem pedidos, nem recusas,
  nem o relatório, que continua com uma linha por arquivo.
- Para o mesmo `order_id`, fica a versão de `updated_at` mais recente, venha ela
  de um lote anterior, de outro arquivo do lote ou de outra linha do mesmo
  arquivo. Uma versão mais velha nunca substitui uma mais nova.
- Reprocessar um lote antigo depois de um mais novo não desfaz o mais novo.

Arquivos permitidos: `src/merge.py`, `src/pipeline.py`, `tests/test_mine_*.py`
