// Armazenamento em memória (arquivo protegido). Use-o nas etapas; não troque por um banco.

import type { IdempotencyRecord, Reservation, Room } from './types.ts';

export class Store {
  readonly rooms = new Map<string, Room>();
  readonly reservations = new Map<string, Reservation>();
  readonly idempotency = new Map<string, IdempotencyRecord>();

  // POST /reset: troca as salas e apaga reservas e chaves.
  reset(rooms: Room[]): void {
    this.rooms.clear();
    this.reservations.clear();
    this.idempotency.clear();
    for (const room of rooms) this.rooms.set(room.id, room);
  }
}

export const store = new Store();
