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

  it.each([4, 7])('AUTH-03 recusa senha com %i caracteres Unicode suplementares', (length) => {
    const result = validateSignup({ name: 'Ana', email: 'ana@example.com', password: '\u{1F600}'.repeat(length) });
    expect(result).toEqual({ ok: false, code: 'PASSWORD_TOO_SHORT', details: { minLength: 8 } });
  });

  it.each([8, 128])('AUTH-03 aceita e preserva senha com %i caracteres Unicode suplementares', (length) => {
    const password = '\u{1F600}'.repeat(length);
    const result = validateSignup({ name: 'Ana', email: 'ana@example.com', password });
    expect(result).toEqual({ ok: true, value: { name: 'Ana', email: 'ana@example.com', password } });
  });

  it('AUTH-03 conta pontos de código sem normalizar caracteres combinantes', () => {
    const password = 'e\u0301'.repeat(4);
    const result = validateSignup({ name: 'Ana', email: 'ana@example.com', password });
    expect(result).toEqual({ ok: true, value: { name: 'Ana', email: 'ana@example.com', password } });
  });

  it.each(['a'.repeat(129), '\u{1F600}'.repeat(129)])('AUTH-03 recusa senha acima de 128 caracteres', (password) => {
    const result = validateSignup({ name: 'Ana', email: 'ana@example.com', password });
    expect(result).toEqual({
      ok: false,
      code: 'VALIDATION_FAILED',
      details: { fields: [{ field: 'password', code: 'INVALID_PASSWORD' }] },
    });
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
