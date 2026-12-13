import { createPrivateKey, createPublicKey, type KeyObject } from 'node:crypto';

export interface PublicJwk {
  kty: 'OKP';
  crv: 'Ed25519';
  x: string;
  kid: string;
  alg: 'EdDSA';
  use: 'sig';
}

/** Chave privada Ed25519 em PKCS#8 DER codificado em base64 (uma linha, própria para variável de ambiente). */
export function parsePrivateKey(base64: string): KeyObject {
  let key: KeyObject;
  try {
    key = createPrivateKey({ key: Buffer.from(base64, 'base64'), format: 'der', type: 'pkcs8' });
  } catch {
    throw new Error('CERT_SIGNING_KEY deve ser uma chave privada PKCS#8 em base64');
  }
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('CERT_SIGNING_KEY deve ser uma chave Ed25519');
  return key;
}

/** JWK da chave pública (RFC 8037) publicado em `/.well-known/skillproof-signing-key` (CERT-03). */
export function publicJwk(publicKey: KeyObject, keyId: string): PublicJwk {
  const { x } = publicKey.export({ format: 'jwk' });
  if (!x) throw new Error('Chave pública sem coordenada x');
  return { kty: 'OKP', crv: 'Ed25519', x, kid: keyId, alg: 'EdDSA', use: 'sig' };
}

export const derivePublicKey = (privateKey: KeyObject): KeyObject => createPublicKey(privateKey);
