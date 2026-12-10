import { describe, expect, it } from 'vitest';
import { isLoginLocked, nextStateAfterFailedLogin } from './login-lockout';

describe('login-lockout', () => {
  it('AUTH-06 não bloqueia antes do 5º erro consecutivo', () => {
    const now = new Date('2026-01-01T12:00:00Z');
    const state = nextStateAfterFailedLogin(3, now);
    expect(state).toEqual({ failedLogins: 4, loginLockedUntil: null });
  });

  it('AUTH-06 bloqueia por 15 minutos no 5º erro consecutivo', () => {
    const now = new Date('2026-01-01T12:00:00Z');
    const state = nextStateAfterFailedLogin(4, now);
    expect(state.failedLogins).toBe(5);
    expect(state.loginLockedUntil).toEqual(new Date('2026-01-01T12:15:00Z'));
  });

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
