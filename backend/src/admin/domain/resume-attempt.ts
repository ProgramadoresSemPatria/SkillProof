import { type AttemptStatus, transition } from '../../attempts/domain/attempt-state';
import { type FrozenDeadline, resumeDeadlines } from '../../attempts/domain/deadlines';

export interface PausedAttemptSource {
  status: AttemptStatus;
  pausedFrom: AttemptStatus | null;
  frozenDeadlines: unknown;
}

export type ResumePlan =
  | { ok: true; status: AttemptStatus; deadlines: { defenseStartAt: Date | null; defenseAnswerAt: Date | null } }
  | { ok: false; status: AttemptStatus };

/**
 * ATT-10: volta ao estado de onde a tentativa pausou e recria os prazos congelados com o tempo
 * que restava. Só a defesa tem prazo correndo nos estados em que se pausa (ver `PauseAttemptService`).
 */
export function planResume(attempt: PausedAttemptSource, now: Date): ResumePlan {
  const next = transition({ status: attempt.status, ...(attempt.pausedFrom && { pausedFrom: attempt.pausedFrom }) }, 'RESUME');
  if (!next.ok) return { ok: false, status: attempt.status };

  const frozen = Array.isArray(attempt.frozenDeadlines) ? (attempt.frozenDeadlines as FrozenDeadline[]) : [];
  const resumed = resumeDeadlines(frozen, now);
  const at = (name: string) => resumed.find((deadline) => deadline.name === name)?.at ?? null;

  return { ok: true, status: next.state.status, deadlines: { defenseStartAt: at('defense.start'), defenseAnswerAt: at('defense.answer') } };
}
