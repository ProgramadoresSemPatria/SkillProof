## Etapa 2: Conflito de horário

Em `src/conflicts.ts`, encontre a reserva da mesma sala que conflita com a nova,
e use em `src/reservations.ts`.

- Duas reservas da mesma sala precisam de **{{bufferMinutes}}** minutos livres
  entre o fim de uma e o início da outra.
- Um conflito responde `409` com `{"error": "RESERVATION_CONFLICT",
  "conflictId"}`, o id da reserva existente, e não grava nada.
- Salas diferentes nunca conflitam.

Arquivos permitidos: `src/conflicts.ts`, `src/reservations.ts`, `tests/mine.*.test.ts`
