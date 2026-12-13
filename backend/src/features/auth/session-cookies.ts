import type { Response } from 'express';
import type { AppConfig } from '../../infra/config/config';
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_MS } from './domain/tokens';

const COOKIE_PATH = '/';

/** Define os dois cookies de sessão (httpOnly, Secure conforme config, SameSite=Lax). */
export function setSessionCookies(res: Response, config: AppConfig, accessToken: string, refreshToken: string): void {
  res.cookie('access_token', accessToken, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'lax',
    path: COOKIE_PATH,
    maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
  res.cookie('refresh_token', refreshToken, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'lax',
    path: COOKIE_PATH,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

/** Expira os dois cookies de sessão (logout). */
export function clearSessionCookies(res: Response, config: AppConfig): void {
  res.clearCookie('access_token', { path: COOKIE_PATH, httpOnly: true, secure: config.cookieSecure, sameSite: 'lax' });
  res.clearCookie('refresh_token', { path: COOKIE_PATH, httpOnly: true, secure: config.cookieSecure, sameSite: 'lax' });
}
