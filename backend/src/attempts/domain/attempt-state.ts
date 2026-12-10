export type AttemptStatus =
  | 'THEORY'
  | 'CHALLENGE'
  | 'ANALYZING'
  | 'DEFENSE'
  | 'EVALUATING'
  | 'APPROVED'
  | 'FAILED'
  | 'PAUSED';

export type AttemptEvent =
  | 'THEORY_PASSED'
  | 'CHALLENGE_CLOSED'
  | 'ANALYSIS_PASSED'
  | 'DEFENSE_ANSWERED'
  | 'APPROVE'
  | 'FAIL'
  | 'RETRY_STAGE'
  | 'PAUSE'
  | 'RESUME';

export interface AttemptState {
  status: AttemptStatus;
  pausedFrom?: AttemptStatus;
}

export type TransitionResult =
  | { ok: true; state: AttemptState }
  | { ok: false; error: 'INVALID_TRANSITION'; from: AttemptStatus; event: AttemptEvent };

// Estados em que a tentativa espera um job ou a IA; só neles cabe PAUSED (ATT-08).
export const ASYNC_STATES: readonly AttemptStatus[] = ['ANALYZING', 'DEFENSE', 'EVALUATING'];

const NEXT: Partial<Record<AttemptStatus, Partial<Record<AttemptEvent, AttemptStatus>>>> = {
  THEORY: { THEORY_PASSED: 'CHALLENGE', RETRY_STAGE: 'THEORY', FAIL: 'FAILED' },
  CHALLENGE: { CHALLENGE_CLOSED: 'ANALYZING' },
  ANALYZING: { ANALYSIS_PASSED: 'DEFENSE', RETRY_STAGE: 'CHALLENGE', FAIL: 'FAILED' },
  DEFENSE: { DEFENSE_ANSWERED: 'EVALUATING', RETRY_STAGE: 'DEFENSE', FAIL: 'FAILED' },
  EVALUATING: { APPROVE: 'APPROVED', RETRY_STAGE: 'DEFENSE', FAIL: 'FAILED' },
};

export function transition(state: AttemptState, event: AttemptEvent): TransitionResult {
  const invalid: TransitionResult = {
    ok: false,
    error: 'INVALID_TRANSITION',
    from: state.status,
    event,
  };

  if (event === 'PAUSE') {
    if (!ASYNC_STATES.includes(state.status)) return invalid;
    return { ok: true, state: { status: 'PAUSED', pausedFrom: state.status } };
  }
  if (event === 'RESUME') {
    if (state.status !== 'PAUSED' || !state.pausedFrom || !ASYNC_STATES.includes(state.pausedFrom)) return invalid;
    return { ok: true, state: { status: state.pausedFrom } };
  }

  const next = NEXT[state.status]?.[event];
  return next ? { ok: true, state: { status: next } } : invalid;
}
