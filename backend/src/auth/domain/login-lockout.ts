export const MAX_FAILED_LOGINS = 5;
export const LOCK_DURATION_MS = 15 * 60 * 1000;

/** Verdadeiro enquanto o bloqueio de 15 min ainda não expirou (checagem antes de validar a senha). */
export function isLoginLocked(state: { loginLockedUntil: Date | null }, now: Date): boolean {
  return !!state.loginLockedUntil && state.loginLockedUntil.getTime() > now.getTime();
}
