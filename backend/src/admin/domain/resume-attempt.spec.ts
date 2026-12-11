import { describe, expect, it } from 'vitest';
import { planResume } from './resume-attempt';

const NOW = new Date('2026-12-20T10:00:00Z');

describe('ATT-10 retomar a tentativa pausada', () => {
  it('ATT-10 volta ao estado de onde pausou e recria o prazo da resposta com o tempo que restava', () => {
    const plan = planResume({ status: 'PAUSED', pausedFrom: 'DEFENSE', frozenDeadlines: [{ name: 'defense.answer', remainingMs: 142_000 }] }, NOW);

    expect(plan).toEqual({ ok: true, status: 'DEFENSE', deadlines: { defenseStartAt: null, defenseAnswerAt: new Date('2026-12-20T10:02:22Z') } });
  });

  it('ATT-10 recria o prazo para iniciar a defesa quando ele estava correndo', () => {
    const plan = planResume({ status: 'PAUSED', pausedFrom: 'DEFENSE', frozenDeadlines: [{ name: 'defense.start', remainingMs: 3_600_000 }] }, NOW);

    expect(plan).toEqual({ ok: true, status: 'DEFENSE', deadlines: { defenseStartAt: new Date('2026-12-20T11:00:00Z'), defenseAnswerAt: null } });
  });

  it('ATT-10 prazo que já tinha vencido ao pausar volta com zero de folga, sem ficar no passado', () => {
    const plan = planResume({ status: 'PAUSED', pausedFrom: 'DEFENSE', frozenDeadlines: [{ name: 'defense.answer', remainingMs: 0 }] }, NOW);

    expect(plan).toMatchObject({ ok: true, deadlines: { defenseAnswerAt: NOW } });
  });

  it('ATT-10 etapas sem prazo (análise e avaliação) voltam sem nenhum prazo novo', () => {
    for (const pausedFrom of ['ANALYZING', 'EVALUATING'] as const) {
      expect(planResume({ status: 'PAUSED', pausedFrom, frozenDeadlines: null }, NOW)).toEqual({
        ok: true,
        status: pausedFrom,
        deadlines: { defenseStartAt: null, defenseAnswerAt: null },
      });
    }
  });

  it('ATT-10 ignora prazos congelados que o domínio não conhece', () => {
    const plan = planResume({ status: 'PAUSED', pausedFrom: 'DEFENSE', frozenDeadlines: [{ name: 'theory.question', remainingMs: 5_000 }] }, NOW);

    expect(plan).toMatchObject({ ok: true, deadlines: { defenseStartAt: null, defenseAnswerAt: null } });
  });

  it('ATT-10 recusa retomar o que não está pausado, informando o estado atual', () => {
    for (const status of ['THEORY', 'CHALLENGE', 'ANALYZING', 'DEFENSE', 'EVALUATING', 'APPROVED', 'FAILED'] as const) {
      expect(planResume({ status, pausedFrom: null, frozenDeadlines: null }, NOW)).toEqual({ ok: false, status });
    }
  });

  it('ATT-10 recusa uma pausa sem estado de origem ou com origem que nunca pausa', () => {
    expect(planResume({ status: 'PAUSED', pausedFrom: null, frozenDeadlines: null }, NOW)).toEqual({ ok: false, status: 'PAUSED' });
    expect(planResume({ status: 'PAUSED', pausedFrom: 'THEORY', frozenDeadlines: null }, NOW)).toEqual({ ok: false, status: 'PAUSED' });
  });
});
