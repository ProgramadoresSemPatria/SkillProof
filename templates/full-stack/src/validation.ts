// Etapa 1: valide o corpo de POST /reservations (STEPS.md).

import type { Config } from './config.ts';
import { NotImplementedError } from './errors.ts';
import type { ReservationInput } from './types.ts';

// Devolve a reserva validada ou lança ApiError(400, 'VALIDATION_ERROR', { field }).
export function validateReservation(body: unknown, config: Config): ReservationInput {
  void body;
  void config;
  throw new NotImplementedError();
}
