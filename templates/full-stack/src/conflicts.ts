// Etapa 2: conflito de horário entre reservas da mesma sala (STEPS.md).

import type { Config } from './config.ts';
import { NotImplementedError } from './errors.ts';
import type { Reservation, ReservationInput } from './types.ts';

// Devolve a reserva existente que conflita com `candidate`, ou undefined.
export function findConflict(
  candidate: ReservationInput,
  existing: Iterable<Reservation>,
  config: Config,
): Reservation | undefined {
  void candidate;
  void existing;
  void config;
  throw new NotImplementedError();
}
