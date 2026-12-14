export type Track = 'AI_ENGINEER' | 'FULL_STACK' | 'DATA_ENGINEER';

export interface UserState {
  hasActiveAttempt: boolean;
  cooldownUntil?: Date | null;
  certifiedTrack?: Track | null;
  certificate?: { expiresAt: Date; revokedAt?: Date | null } | null;
}

export type Eligibility =
  | { ok: true }
  | { ok: false; reason: 'ACTIVE_ATTEMPT' | 'VALID_CERTIFICATE' | 'ROLE_LOCKED' }
  | { ok: false; reason: 'COOLDOWN'; until: Date };

export function canStartAttempt(user: UserState, now: Date, track: Track): Eligibility {
  if (user.hasActiveAttempt) return { ok: false, reason: 'ACTIVE_ATTEMPT' };

  if (user.cooldownUntil && user.cooldownUntil.getTime() > now.getTime()) {
    return { ok: false, reason: 'COOLDOWN', until: user.cooldownUntil };
  }

  const cert = user.certificate;
  if (cert && !cert.revokedAt && cert.expiresAt.getTime() > now.getTime()) {
    return { ok: false, reason: 'VALID_CERTIFICATE' };
  }

  // Com o certificado vencido ou revogado, a role continua travada (CERT-05).
  if (user.certifiedTrack && user.certifiedTrack !== track) {
    return { ok: false, reason: 'ROLE_LOCKED' };
  }

  return { ok: true };
}
