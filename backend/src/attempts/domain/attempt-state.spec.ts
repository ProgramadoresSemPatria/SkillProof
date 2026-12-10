import { describe, expect, it } from 'vitest';
import {
  ASYNC_STATES,
  type AttemptEvent,
  type AttemptStatus,
  transition,
} from './attempt-state';

const ALL: AttemptStatus[] = [
  'THEORY', 'CHALLENGE', 'ANALYZING', 'DEFENSE', 'EVALUATING', 'APPROVED', 'FAILED', 'PAUSED',
];

const VALID: [AttemptStatus, AttemptEvent, AttemptStatus][] = [
  ['THEORY', 'THEORY_PASSED', 'CHALLENGE'],
  ['CHALLENGE', 'CHALLENGE_CLOSED', 'ANALYZING'],
  ['ANALYZING', 'ANALYSIS_PASSED', 'DEFENSE'],
  ['DEFENSE', 'DEFENSE_ANSWERED', 'EVALUATING'],
  ['EVALUATING', 'APPROVE', 'APPROVED'],
  ['THEORY', 'FAIL', 'FAILED'],
  ['ANALYZING', 'FAIL', 'FAILED'],
  ['DEFENSE', 'FAIL', 'FAILED'],
  ['EVALUATING', 'FAIL', 'FAILED'],
  ['THEORY', 'RETRY_STAGE', 'THEORY'],
  ['ANALYZING', 'RETRY_STAGE', 'CHALLENGE'],
  ['DEFENSE', 'RETRY_STAGE', 'DEFENSE'],
  ['EVALUATING', 'RETRY_STAGE', 'DEFENSE'],
];

const EVENTS: AttemptEvent[] = [
  'THEORY_PASSED', 'CHALLENGE_CLOSED', 'ANALYSIS_PASSED', 'DEFENSE_ANSWERED',
  'APPROVE', 'FAIL', 'RETRY_STAGE', 'PAUSE', 'RESUME',
];

describe('transition', () => {
  it.each(VALID)('ATT-08 aceita %s --%s--> %s', (from, event, to) => {
    expect(transition({ status: from }, event)).toEqual({ ok: true, state: { status: to } });
  });

  it('ATT-08 recusa toda transição fora das válidas', () => {
    const allowed = new Set(VALID.map(([f, e]) => `${f}:${e}`));
    for (const from of ALL) {
      for (const event of EVENTS) {
        if (allowed.has(`${from}:${event}`) || event === 'PAUSE' || event === 'RESUME') continue;
        expect(transition({ status: from }, event).ok, `${from} ${event}`).toBe(false);
      }
    }
  });

  it('ATT-08 pausa só a partir dos estados assíncronos e guarda a origem', () => {
    for (const from of ALL) {
      const result = transition({ status: from }, 'PAUSE');
      if (ASYNC_STATES.includes(from)) {
        expect(result).toEqual({ ok: true, state: { status: 'PAUSED', pausedFrom: from } });
      } else {
        expect(result.ok).toBe(false);
      }
    }
  });

  it('ATT-10 retoma para o estado de onde pausou e recusa RESUME fora de PAUSED', () => {
    expect(transition({ status: 'PAUSED', pausedFrom: 'ANALYZING' }, 'RESUME')).toEqual({
      ok: true,
      state: { status: 'ANALYZING' },
    });
    expect(transition({ status: 'THEORY' }, 'RESUME').ok).toBe(false);
    expect(transition({ status: 'PAUSED', pausedFrom: 'APPROVED' }, 'RESUME').ok).toBe(false);
  });

  it('ATT-08 estados finais não aceitam nenhum evento', () => {
    for (const status of ['APPROVED', 'FAILED'] as const) {
      for (const event of EVENTS) expect(transition({ status }, event).ok).toBe(false);
    }
  });
});
