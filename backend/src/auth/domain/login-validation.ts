// Validação pura do corpo de login (contrato LoginRequest: email/password obrigatórios).
export interface LoginPayload {
  email: string;
  password: string;
}

export type LoginValidationResult = { ok: true; value: LoginPayload } | { ok: false; fields: string[] };

export function validateLogin(body: Record<string, unknown>): LoginValidationResult {
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const fields: string[] = [];
  if (!email) fields.push('email');
  if (!password) fields.push('password');

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: { email, password } };
}
