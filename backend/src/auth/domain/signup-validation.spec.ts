import { describe, expect, it } from 'vitest';
import { validateSignup } from './signup-validation';

describe('validateSignup', () => {
  it('AUTH-01 aceita nome, e-mail válido e senha com 8+ caracteres', () => {
    const result = validateSignup({ name: 'Ana', email: 'ana@example.com', password: '12345678' });
    expect(result).toEqual({ ok: true, value: { name: 'Ana', email: 'ana@example.com', password: '12345678' } });
  });

  it('AUTH-03 recusa senha com menos de 8 caracteres indicando o mínimo', () => {
    const result = validateSignup({ name: 'Ana', email: 'ana@example.com', password: '1234567' });
    expect(result).toEqual({ ok: false, code: 'PASSWORD_TOO_SHORT', details: { minLength: 8 } });
  });

  it('AUTH-01 recusa e-mail em formato inválido com VALIDATION_FAILED', () => {
    const result = validateSignup({ name: 'Ana', email: 'nao-e-email', password: '12345678' });
    expect(result).toEqual({ ok: false, code: 'VALIDATION_FAILED', details: { fields: [{ field: 'email', code: 'INVALID_EMAIL' }] } });
  });

  it('AUTH-01 recusa nome vazio com VALIDATION_FAILED', () => {
    const result = validateSignup({ name: '', email: 'ana@example.com', password: '12345678' });
    expect(result).toEqual({ ok: false, code: 'VALIDATION_FAILED', details: { fields: [{ field: 'name', code: 'INVALID_NAME' }] } });
  });

  it('acumula todos os campos inválidos em details.fields', () => {
    const result = validateSignup({ name: '', email: 'nao-e-email', password: '12345678' });
    expect(result).toEqual({ ok: false, code: 'VALIDATION_FAILED', details: { fields: [{ field: 'name', code: 'INVALID_NAME' }, { field: 'email', code: 'INVALID_EMAIL' }] } });
  });
});
