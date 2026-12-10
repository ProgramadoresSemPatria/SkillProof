import { describe, expect, it } from 'vitest';
import { buildMe } from './me';

describe('buildMe', () => {
  it('monta a resposta Me com elegibilidade livre para um usuário novo', () => {
    const user = { id: '1', name: 'Ana', email: 'ana@example.com', role: 'USER' as const };
    const now = new Date('2026-01-01T00:00:00Z');

    expect(buildMe(user, now)).toEqual({
      user,
      github: null,
      activeAttempt: null,
      cooldownUntil: null,
      certificate: null,
      eligibility: { canStart: true, blockedReason: null, until: null },
      serverTime: '2026-01-01T00:00:00.000Z',
    });
  });
});
