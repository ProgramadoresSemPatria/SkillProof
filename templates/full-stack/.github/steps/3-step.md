## Etapa 3: Cancelamento e idempotência

- `DELETE /reservations/:id` responde `204` e libera o horário. Um id que não
  existe (ou já cancelado) responde `404` com `{"error": "NOT_FOUND"}`.
- Com o header `Idempotency-Key`, repetir o mesmo pedido devolve `201` com a
  mesma reserva, sem criar outra. A mesma chave com outro corpo responde `422`
  com `{"error": "IDEMPOTENCY_KEY_REUSED"}`. Implemente a comparação em
  `src/idempotency.ts`.
- Ordem das checagens: validação, sala, idempotência e só então conflito, para
  que a repetição de um pedido não conflite consigo mesma.

Arquivos permitidos: `src/idempotency.ts`, `src/reservations.ts`, `tests/mine.*.test.ts`
