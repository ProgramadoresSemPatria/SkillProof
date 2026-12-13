import { describe, expect, it } from 'vitest';
import { timing } from '../../../common/domain/timing';
import { registerStageFailure } from './stage-tries';

const now = new Date('2026-06-01T12:00:00Z');

describe('registerStageFailure', () => {
  it('ATT-06 a 1ª reprovação permite refazer a mesma etapa', () => {
    expect(registerStageFailure('CHALLENGE', 1, timing(false), now)).toEqual({
      outcome: 'RETRY',
      stage: 'CHALLENGE',
    });
  });

  it('ATT-07 a 2ª reprovação na mesma etapa encerra como FAILED', () => {
    expect(registerStageFailure('DEFENSE', 2, timing(false), now).outcome).toBe('FAILED');
  });

  it('ATT-04 calcula o fim da carência de 3 dias', () => {
    expect(registerStageFailure('THEORY', 2, timing(false), now)).toEqual({
      outcome: 'FAILED',
      stage: 'THEORY',
      cooldownUntil: new Date('2026-06-04T12:00:00Z'),
    });
  });

  it('ATT-04 a carência é 0 no modo demo', () => {
    const result = registerStageFailure('THEORY', 2, timing(true), now);
    expect(result).toMatchObject({ outcome: 'FAILED', cooldownUntil: now });
  });
});
