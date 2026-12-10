import { describe, expect, it } from 'vitest';
import { assertProductionSafe } from './production-safety';

describe('assertProductionSafe', () => {
  it('aceita COOKIE_SECURE=false e HTTP fora de produção', () => {
    expect(() => assertProductionSafe(undefined, false, 'http://localhost:3000')).not.toThrow();
  });

  it('recusa COOKIE_SECURE=false em produção', () => {
    expect(() => assertProductionSafe('production', false, 'https://app.skillproof.dev')).toThrow(/COOKIE_SECURE/);
  });

  it('recusa FRONTEND_ORIGIN em HTTP em produção', () => {
    expect(() => assertProductionSafe('production', true, 'http://app.skillproof.dev')).toThrow(/FRONTEND_ORIGIN/);
  });

  it('aceita HTTPS e COOKIE_SECURE=true em produção', () => {
    expect(() => assertProductionSafe('production', true, 'https://app.skillproof.dev')).not.toThrow();
  });
});
