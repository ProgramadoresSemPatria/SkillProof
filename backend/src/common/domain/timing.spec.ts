import { describe, expect, it } from 'vitest';
import { timing } from './timing';

describe('timing', () => {
  it('DEMO-01 usa os tempos normais fora do modo demo', () => {
    expect(timing(false)).toEqual({
      pipelineTimeoutMs: 600_000,
      theoryQuestions: 15,
      theoryQuestionMs: 180_000,
      challengeMs: 3_600_000,
      defenseStartMs: 86_400_000,
      defenseAnswerMs: 240_000,
      defenseQuestions: 6,
      graceMs: 259_200_000,
    });
  });

  it('DEMO-01 não limita o tempo e zera a carência no modo demo', () => {
    expect(timing(true)).toEqual({
      pipelineTimeoutMs: 600_000,
      theoryQuestions: 5,
      theoryQuestionMs: 31_536_000_000,
      challengeMs: 31_536_000_000,
      defenseStartMs: 31_536_000_000,
      defenseAnswerMs: 31_536_000_000,
      defenseQuestions: 3,
      graceMs: 0,
    });
  });
});
