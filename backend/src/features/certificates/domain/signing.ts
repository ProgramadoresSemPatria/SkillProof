import {
  createHash,
  type KeyObject,
  randomInt,
  sign as edSign,
  verify as edVerify,
} from 'node:crypto';

// Crockford base32 sem I, L, O, U: evita caracteres confundíveis na leitura.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CODE_PATTERN = /^SKP-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;

export function generateCertificateCode(): string {
  const chars = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]);
  return `SKP-${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

// Canonicalização JCS (RFC 8785): chaves ordenadas por unidade UTF-16 e números como no ECMAScript.
export function canonicalize(value: Json): string {
  if (value === null || typeof value !== 'object') {
    // Com /u, pares válidos representam um único ponto fora da faixa de substitutos.
    if (typeof value === 'string' && /[\uD800-\uDFFF]/u.test(value)) {
      throw new Error('Unicode inválido no payload');
    }
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error('Número não finito não existe em JSON');
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${canonicalize(k)}:${canonicalize(value[k] as Json)}`).join(',')}}`;
}

export function hashPayload(canonicalPayload: string): string {
  return createHash('sha256').update(canonicalPayload, 'utf8').digest('hex');
}

export function signPayload(canonicalPayload: string, privateKey: KeyObject): string {
  if (privateKey.type !== 'private' || privateKey.asymmetricKeyType !== 'ed25519') {
    throw new Error('A assinatura exige uma chave privada Ed25519');
  }
  return edSign(null, Buffer.from(canonicalPayload, 'utf8'), privateKey).toString('base64url');
}

export function verifyPayload(
  canonicalPayload: string,
  signature: string,
  publicKey: KeyObject,
): boolean {
  try {
    if (publicKey.type !== 'public' || publicKey.asymmetricKeyType !== 'ed25519') return false;
    return edVerify(
      null,
      Buffer.from(canonicalPayload, 'utf8'),
      publicKey,
      Buffer.from(signature, 'base64url'),
    );
  } catch {
    return false;
  }
}
