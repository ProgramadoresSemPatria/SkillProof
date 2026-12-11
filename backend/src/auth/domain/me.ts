// Monta a resposta `Me` do contrato (signup/login/me). activeAttempt e
// certificate ainda são `null`: GET /v1/me passa a preenchê-los em T28.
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

export function buildMe(user: MeUser, now: Date, github: { login: string } | null = null): Me {
  return {
    user,
    github,
    activeAttempt: null,
    cooldownUntil: null,
    certificate: null,
    eligibility: { canStart: true, blockedReason: null, until: null },
    serverTime: now.toISOString(),
  };
}
