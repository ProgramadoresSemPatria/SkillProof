// Solução de referência da etapa 2 (fora do template publicado).

import type { Config } from './config.ts';
import type { Reservation, ReservationInput } from './types.ts';

export function findConflict(
  candidate: ReservationInput,
  existing: Iterable<Reservation>,
  config: Config,
): Reservation | undefined {
  const buffer = config.bufferMinutes * 60_000;
  for (const reservation of existing) {
    if (reservation.roomId !== candidate.roomId) continue;
    const startsAfter = candidate.start.getTime() >= reservation.end.getTime() + buffer;
    const endsBefore = candidate.end.getTime() + buffer <= reservation.start.getTime();
    if (!startsAfter && !endsBefore) return reservation;
  }
  return undefined;
}
