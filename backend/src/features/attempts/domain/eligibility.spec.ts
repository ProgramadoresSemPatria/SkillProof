import { describe, expect, it } from 'vitest';
import { canStartAttempt, type UserState } from './eligibility';

const now = new Date('2026-06-01T12:00:00Z');
const free: UserState = { hasActiveAttempt: false };

describe('canStartAttempt', () => {
  it('ATT-01 libera usuário sem tentativa, carência nem certificado', () => {
    expect(canStartAttempt(free, now, 'FULL_STACK')).toEqual({ ok: true });
  });

  it('ATT-02 bloqueia uma segunda tentativa ativa em qualquer role', () => {
    expect(canStartAttempt({ ...free, hasActiveAttempt: true }, now, 'AI_ENGINEER')).toEqual({
      ok: false,
      reason: 'ACTIVE_ATTEMPT',
    });
  });

  it('ATT-03 bloqueia durante a carência e informa quando termina', () => {
    const until = new Date('2026-06-02T12:00:00Z');
    expect(canStartAttempt({ ...free, cooldownUntil: until }, now, 'FULL_STACK')).toEqual({
      ok: false,
      reason: 'COOLDOWN',
      until,
    });
  });

  it('ATT-03 libera quando a carência termina exatamente agora', () => {
    expect(canStartAttempt({ ...free, cooldownUntil: now }, now, 'FULL_STACK')).toEqual({
      ok: true,
    });
  });

  it('ATT-05 bloqueia com certificado válido, mesmo em outra role', () => {
    const user: UserState = {
      ...free,
      certifiedTrack: 'FULL_STACK',
      certificate: { expiresAt: new Date('2027-01-01T00:00:00Z') },
    };
    expect(canStartAttempt(user, now, 'AI_ENGINEER')).toEqual({
      ok: false,
      reason: 'VALID_CERTIFICATE',
    });
  });

  it('ATT-05 certificado revogado ou vencido não bloqueia por si só', () => {
    const revoked: UserState = {
      ...free,
      certificate: { expiresAt: new Date('2027-01-01T00:00:00Z'), revokedAt: now },
    };
    const expired: UserState = { ...free, certificate: { expiresAt: now } };
    expect(canStartAttempt(revoked, now, 'FULL_STACK').ok).toBe(true);
    expect(canStartAttempt(expired, now, 'FULL_STACK').ok).toBe(true);
  });

  it('CERT-05 mantém a role travada depois que o certificado vence', () => {
    const user: UserState = {
      ...free,
      certifiedTrack: 'FULL_STACK',
      certificate: { expiresAt: new Date('2026-01-01T00:00:00Z') },
    };
    expect(canStartAttempt(user, now, 'AI_ENGINEER')).toEqual({
      ok: false,
      reason: 'ROLE_LOCKED',
    });
    expect(canStartAttempt(user, now, 'FULL_STACK').ok).toBe(true);
  });
});
