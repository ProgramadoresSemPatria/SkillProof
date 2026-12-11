// Solução de referência das etapas 1 a 3 (fora do template publicado).

import { randomUUID } from 'node:crypto';

import { loadConfig } from './config.ts';
import { findConflict } from './conflicts.ts';
import { ApiError } from './errors.ts';
import { fingerprint } from './idempotency.ts';
import { store } from './store.ts';
import type { Reservation } from './types.ts';
import { validateReservation } from './validation.ts';

export function createReservation(body: unknown, idempotencyKey?: string): Reservation {
  const config = loadConfig();
  const input = validateReservation(body, config);
  if (!store.rooms.has(input.roomId)) throw new ApiError(404, 'ROOM_NOT_FOUND');

  const print = fingerprint(input);
  if (idempotencyKey !== undefined) {
    const previous = store.idempotency.get(idempotencyKey);
    if (previous) {
      const reservation = store.reservations.get(previous.reservationId);
      if (previous.fingerprint !== print) throw new ApiError(422, 'IDEMPOTENCY_KEY_REUSED');
      if (reservation) return reservation;
    }
  }

  const conflict = findConflict(input, store.reservations.values(), config);
  if (conflict) throw new ApiError(409, 'RESERVATION_CONFLICT', { conflictId: conflict.id });

  const reservation: Reservation = { id: randomUUID(), ...input };
  store.reservations.set(reservation.id, reservation);
  if (idempotencyKey !== undefined) {
    store.idempotency.set(idempotencyKey, { fingerprint: print, reservationId: reservation.id });
  }
  return reservation;
}

export function listReservations(roomId?: string): Reservation[] {
  return [...store.reservations.values()]
    .filter((reservation) => roomId === undefined || reservation.roomId === roomId)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function cancelReservation(id: string): void {
  if (!store.reservations.delete(id)) throw new ApiError(404, 'NOT_FOUND');
}
