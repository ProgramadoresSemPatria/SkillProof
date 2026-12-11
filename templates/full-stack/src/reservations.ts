// Etapas 1 a 3: as operações que o servidor chama (STEPS.md).

import { NotImplementedError } from './errors.ts';
import type { Reservation } from './types.ts';

// POST /reservations. `idempotencyKey` é o header Idempotency-Key (etapa 3).
export function createReservation(body: unknown, idempotencyKey?: string): Reservation {
  void body;
  void idempotencyKey;
  throw new NotImplementedError();
}

// GET /reservations e GET /reservations?roomId=...
export function listReservations(roomId?: string): Reservation[] {
  void roomId;
  throw new NotImplementedError();
}

// DELETE /reservations/:id (etapa 3).
export function cancelReservation(id: string): void {
  void id;
  throw new NotImplementedError();
}
