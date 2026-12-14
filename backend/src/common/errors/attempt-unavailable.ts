import type { Attempt } from '@prisma/client';
import { DomainError } from './domain-error';

/** Ação que o estado atual da tentativa não permite: 409 `ATTEMPT_PAUSED` se pausada, senão `INVALID_TRANSITION`. */
export function attemptUnavailable(attempt: Attempt): DomainError {
  if (attempt.status === 'PAUSED') return new DomainError(409, 'ATTEMPT_PAUSED', 'Tentativa pausada');
  return new DomainError(409, 'INVALID_TRANSITION', 'Ação inválida para o estado atual', { status: attempt.status });
}
