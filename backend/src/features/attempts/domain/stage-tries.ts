import type { Timing } from '../../../common/domain/timing';

export type Stage = 'THEORY' | 'CHALLENGE' | 'DEFENSE';

export const MAX_STAGE_TRIES = 2;

export type StageFailure =
  | { outcome: 'RETRY'; stage: Stage }
  | { outcome: 'FAILED'; stage: Stage; cooldownUntil: Date };

// `triesUsed` conta as tentativas da etapa já usadas, incluindo a que acabou de reprovar.
export function registerStageFailure(
  stage: Stage,
  triesUsed: number,
  timing: Timing,
  now: Date,
): StageFailure {
  if (triesUsed < MAX_STAGE_TRIES) return { outcome: 'RETRY', stage };
  return { outcome: 'FAILED', stage, cooldownUntil: new Date(now.getTime() + timing.graceMs) };
}
