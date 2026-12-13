import { createHash, randomBytes } from 'node:crypto';

// Claims do access token (JWT, 15 min — AUTH-05).
export interface AccessTokenClaims {
  sub: string;
  role: 'USER' | 'ADMIN';
}

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias

/** Refresh token opaco (não é JWT). O valor em claro só existe no cookie do cliente. */
export function generateRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

/** SHA-256 do refresh token, persistido com índice único (não argon2id: token já é alta entropia). */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
