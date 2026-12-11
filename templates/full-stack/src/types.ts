// Tipos do domínio (arquivo protegido).

export interface Room {
  id: string;
  name: string;
}

// Uma reserva já validada: datas como Date, em UTC.
export interface ReservationInput {
  roomId: string;
  guest: string;
  start: Date;
  end: Date;
}

export interface Reservation extends ReservationInput {
  id: string;
}

// O que a etapa 3 guarda para cada Idempotency-Key.
export interface IdempotencyRecord {
  fingerprint: string;
  reservationId: string;
}
