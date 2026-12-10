// Monta a resposta `Me` do contrato (signup/login). github, activeAttempt e
// certificate são sempre `null` porque, nesta fase, nada no sistema ainda
// cria GithubAccount/Attempt/Certificate (T26+); revisar junto de GET /v1/me
// (T28), quando essas tabelas passarem a ser escritas.
export interface MeUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface Me {
  user: MeUser;
  github: { login: string } | null;
  activeAttempt: unknown | null;
  cooldownUntil: string | null;
  certificate: unknown | null;
  eligibility: { canStart: boolean; blockedReason: string | null; until: string | null };
  serverTime: string;
}

export function buildMe(user: MeUser, now: Date): Me {
  return {
    user,
    github: null,
    activeAttempt: null,
    cooldownUntil: null,
    certificate: null,
    eligibility: { canStart: true, blockedReason: null, until: null },
    serverTime: now.toISOString(),
  };
}
