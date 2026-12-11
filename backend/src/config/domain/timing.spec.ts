import { describe, expect, it } from 'vitest';
import { timing } from './timing';

describe('timing', () => {
  it('DEMO-01 usa os tempos normais fora do modo demo', () => {
    expect(timing(false)).toEqual({
      pipelineTimeoutMs: 600_000,
      theoryQuestionMs: 180_000,
      challengeMs: 3_600_000,
      defenseStartMs: 86_400_000,
      defenseAnswerMs: 240_000,
      defenseQuestions: 6,
      graceMs: 259_200_000,
    });
  });

  it('DEMO-01 usa os tempos curtos e carência zero no modo demo', () => {
    expect(timing(true)).toEqual({
      pipelineTimeoutMs: 600_000,
      theoryQuestionMs: 20_000,
      challengeMs: 300_000,
      defenseStartMs: 86_400_000,
      defenseAnswerMs: 60_000,
      defenseQuestions: 3,
      graceMs: 0,
    });
  });
});
