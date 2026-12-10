import { describe, expect, it } from 'vitest';
import { isLoginLocked } from './login-lockout';

describe('login-lockout', () => {
  it('isLoginLocked é true um pouco antes dos 15 minutos', () => {
    const lockedUntil = new Date('2026-01-01T12:15:00Z');
    const justBefore = new Date('2026-01-01T12:14:59Z');
    expect(isLoginLocked({ loginLockedUntil: lockedUntil }, justBefore)).toBe(true);
  });

  it('isLoginLocked é false um pouco depois dos 15 minutos', () => {
    const lockedUntil = new Date('2026-01-01T12:15:00Z');
    const justAfter = new Date('2026-01-01T12:15:01Z');
    expect(isLoginLocked({ loginLockedUntil: lockedUntil }, justAfter)).toBe(false);
  });

  it('isLoginLocked é false sem bloqueio ativo', () => {
    expect(isLoginLocked({ loginLockedUntil: null }, new Date())).toBe(false);
  });
});
