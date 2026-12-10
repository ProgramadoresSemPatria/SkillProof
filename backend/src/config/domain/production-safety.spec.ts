import { describe, expect, it } from 'vitest';
import { assertProductionSafe } from './production-safety';

const SHORT_SECRET = 'x';
const LONG_SECRET = 'a'.repeat(32);

describe('assertProductionSafe', () => {
  it('aceita COOKIE_SECURE=false, HTTP e segredo curto fora de produção', () => {
    expect(() => assertProductionSafe(undefined, false, 'http://localhost:3000', SHORT_SECRET)).not.toThrow();
  });

  it('recusa COOKIE_SECURE=false em produção', () => {
    expect(() => assertProductionSafe('production', false, 'https://app.skillproof.dev', LONG_SECRET)).toThrow(/COOKIE_SECURE/);
  });

  it('recusa FRONTEND_ORIGIN em HTTP em produção', () => {
    expect(() => assertProductionSafe('production', true, 'http://app.skillproof.dev', LONG_SECRET)).toThrow(/FRONTEND_ORIGIN/);
  });

  it('recusa JWT_SECRET com menos de 32 caracteres em produção', () => {
    expect(() => assertProductionSafe('production', true, 'https://app.skillproof.dev', SHORT_SECRET)).toThrow(/JWT_SECRET/);
  });

  it('aceita JWT_SECRET com exatamente 32 caracteres em produção', () => {
    expect(() => assertProductionSafe('production', true, 'https://app.skillproof.dev', LONG_SECRET)).not.toThrow();
  });

  it('aceita HTTPS, COOKIE_SECURE=true e segredo longo em produção', () => {
    expect(() => assertProductionSafe('production', true, 'https://app.skillproof.dev', LONG_SECRET)).not.toThrow();
  });
});
