import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { derivePublicKey, parsePrivateKey, publicJwk } from './signing-key';

const ed = generateKeyPairSync('ed25519').privateKey;
const base64 = ed.export({ type: 'pkcs8', format: 'der' }).toString('base64');

describe('chave de assinatura', () => {
  it('CERT-03 a chave pública sai como JWK OKP/Ed25519 com o keyId', () => {
    const jwk = publicJwk(derivePublicKey(parsePrivateKey(base64)), 'skp-2026-12');

    expect(jwk).toMatchObject({ kty: 'OKP', crv: 'Ed25519', kid: 'skp-2026-12', alg: 'EdDSA', use: 'sig' });
    expect(jwk.x).toBe(ed.export({ format: 'jwk' }).x);
    expect('d' in jwk).toBe(false);
  });

  it('CERT-02 recusa chave que não é PKCS#8 em base64', () => {
    expect(() => parsePrivateKey('nao-e-uma-chave')).toThrow('CERT_SIGNING_KEY');
  });

  it('CERT-02 recusa chave de outro algoritmo', () => {
    const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    expect(() => parsePrivateKey(rsa.export({ type: 'pkcs8', format: 'der' }).toString('base64'))).toThrow('Ed25519');
  });
});
