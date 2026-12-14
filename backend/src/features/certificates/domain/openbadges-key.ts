import { createPrivateKey, type KeyObject } from 'node:crypto';

/** RS256 com chave menor que 2048 bits é recusado pelo `jose` e pela RFC 7518 §3.3. */
const MIN_MODULUS_BITS = 2048;

export interface OpenBadgesPublicJwk {
  kty: 'RSA';
  n: string;
  e: string;
  kid: string;
  alg: 'RS256';
  use: 'sig';
}

/** Chave privada RSA do Open Badges (AD-020) em PKCS#8 DER codificado em base64, numa linha. */
export function parseOpenBadgesPrivateKey(base64: string): KeyObject {
  let key: KeyObject;
  try {
    key = createPrivateKey({ key: Buffer.from(base64, 'base64'), format: 'der', type: 'pkcs8' });
  } catch {
    throw new Error('OPENBADGES_SIGNING_KEY deve ser uma chave privada PKCS#8 em base64');
  }
  if (key.asymmetricKeyType !== 'rsa') throw new Error('OPENBADGES_SIGNING_KEY deve ser uma chave RSA');
  if ((key.asymmetricKeyDetails?.modulusLength ?? 0) < MIN_MODULUS_BITS) {
    throw new Error(`OPENBADGES_SIGNING_KEY deve ter ao menos ${MIN_MODULUS_BITS} bits`);
  }
  return key;
}

/** JWK da chave pública (RFC 7517) publicado em `/.well-known/skillproof-openbadges-key` (P3-07). */
export function openBadgesPublicJwk(publicKey: KeyObject, keyId: string): OpenBadgesPublicJwk {
  const { n, e } = publicKey.export({ format: 'jwk' });
  if (!n || !e) throw new Error('Chave pública RSA sem módulo ou expoente');
  return { kty: 'RSA', n, e, kid: keyId, alg: 'RS256', use: 'sig' };
}
