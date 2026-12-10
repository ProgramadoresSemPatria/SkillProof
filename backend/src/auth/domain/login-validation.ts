// Validação pura do corpo de login (contrato LoginRequest: email/password obrigatórios).
export interface LoginPayload {
  email: string;
  password: string;
}

type FieldError = { field: string; code: string };
export type LoginValidationResult = { ok: true; value: LoginPayload } | { ok: false; fields: FieldError[] };

export function validateLogin(body: Record<string, unknown>): LoginValidationResult {
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const fields: FieldError[] = [];
  if (!email) fields.push({ field: 'email', code: 'INVALID_EMAIL' });
  if (!password) fields.push({ field: 'password', code: 'INVALID_PASSWORD' });

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: { email, password } };
}
