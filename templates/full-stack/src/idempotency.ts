// Etapa 3: o que identifica um pedido repetido com a mesma Idempotency-Key (STEPS.md).

import { NotImplementedError } from './errors.ts';
import type { ReservationInput } from './types.ts';

// Mesmo pedido → mesma impressão; qualquer campo diferente → impressão diferente.
export function fingerprint(input: ReservationInput): string {
  void input;
  throw new NotImplementedError();
}
