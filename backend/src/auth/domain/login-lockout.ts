// Decisão pura de bloqueio de login (AUTH-06). A atualização em si (incremento
// atômico de failedLogins e gravação de loginLockedUntil numa única instrução
// SQL) é feita no banco; aqui só decidimos os valores a partir do estado atual.
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
export { MAX_FAILED_LOGINS, LOCK_DURATION_MS };

export interface LoginLockState {
  failedLogins: number;
  loginLockedUntil: Date | null;
}

/** Verdadeiro enquanto o bloqueio de 15 min ainda não expirou (checagem antes de validar a senha). */
export function isLoginLocked(state: Pick<LoginLockState, 'loginLockedUntil'>, now: Date): boolean {
  return !!state.loginLockedUntil && state.loginLockedUntil.getTime() > now.getTime();
}

/** Próximo estado após uma senha errada: no 5º erro consecutivo, bloqueia por 15 min. */
export function nextStateAfterFailedLogin(failedLogins: number, now: Date): LoginLockState {
  const next = failedLogins + 1;
  return {
    failedLogins: next,
    loginLockedUntil: next >= MAX_FAILED_LOGINS ? new Date(now.getTime() + LOCK_DURATION_MS) : null,
  };
}
