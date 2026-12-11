// Solução de referência da etapa 3 (fora do template publicado).

import type { ReservationInput } from './types.ts';

export function fingerprint(input: ReservationInput): string {
  return JSON.stringify([input.roomId, input.guest, input.start.toISOString(), input.end.toISOString()]);
}
