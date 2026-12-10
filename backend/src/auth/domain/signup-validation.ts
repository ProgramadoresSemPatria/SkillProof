// Validação pura do cadastro (AUTH-01, AUTH-03). O formato de erro segue o
// SignupRequest/ErrorCode do contrato: PASSWORD_TOO_SHORT é distinto dos
// demais campos inválidos (VALIDATION_FAILED), conforme AUTH-03.
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;
const MAX_NAME = 120;
const MAX_EMAIL = 254;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
}

export type SignupValidationError =
  | { code: 'PASSWORD_TOO_SHORT'; details: { minLength: number } }
  | { code: 'VALIDATION_FAILED'; details: { fields: { field: string; code: string }[] } };

export type SignupValidationResult = { ok: true; value: SignupPayload } | ({ ok: false } & SignupValidationError);

export function validateSignup(body: Record<string, unknown>): SignupValidationResult {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const passwordLength = Array.from(password).length;

  // AUTH-03: menos de 8 caracteres recusa com o mínimo, antes dos demais campos.
  if (passwordLength < MIN_PASSWORD) {
    return { ok: false, code: 'PASSWORD_TOO_SHORT', details: { minLength: MIN_PASSWORD } };
  }

  // Formato de `fields` segue o exemplo do contrato (api.openapi.yaml,
  // POST /v1/auth/signup, 400 erro-validacao): `{ field, code }`, não uma
  // lista de strings — o frontend lê `entry.field`.
  const fields: { field: string; code: string }[] = [];
  if (!name || name.length > MAX_NAME) fields.push({ field: 'name', code: 'INVALID_NAME' });
  if (!email || email.length > MAX_EMAIL || !EMAIL_RE.test(email)) fields.push({ field: 'email', code: 'INVALID_EMAIL' });
  if (passwordLength > MAX_PASSWORD) fields.push({ field: 'password', code: 'INVALID_PASSWORD' });

  if (fields.length > 0) {
    return { ok: false, code: 'VALIDATION_FAILED', details: { fields } };
  }

  return { ok: true, value: { name, email, password } };
}
