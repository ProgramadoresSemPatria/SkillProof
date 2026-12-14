import { describe, expect, it } from 'vitest';
import { validateLogin } from './login-validation';

describe('validateLogin', () => {
  it('aceita email e senha presentes', () => {
    const result = validateLogin({ email: 'ana@example.com', password: 'x' });
    expect(result).toEqual({ ok: true, value: { email: 'ana@example.com', password: 'x' } });
  });

  it('recusa quando email está ausente', () => {
    const result = validateLogin({ password: 'x' });
    expect(result).toEqual({ ok: false, fields: [{ field: 'email', code: 'INVALID_EMAIL' }] });
  });

  it('recusa quando senha está ausente', () => {
    const result = validateLogin({ email: 'ana@example.com' });
    expect(result).toEqual({ ok: false, fields: [{ field: 'password', code: 'INVALID_PASSWORD' }] });
  });
});
