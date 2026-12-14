import { createPublicKey, generateKeyPairSync, type KeyObject } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { openBadgesPublicJwk, parseOpenBadgesPrivateKey } from './openbadges-key';

const toBase64 = (key: KeyObject) =>
  key.export({ type: 'pkcs8', format: 'der' }).toString('base64');

const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;

describe('chave do Open Badges', () => {
  it('P3-07 a chave pública sai como JWK RSA com o keyId, RS256 e sem a parte privada', () => {
    const jwk = openBadgesPublicJwk(createPublicKey(parseOpenBadgesPrivateKey(toBase64(rsa))), 'skp-ob-2026-12');
    const expected = rsa.export({ format: 'jwk' });

    expect(jwk).toStrictEqual({ kty: 'RSA', n: expected.n, e: expected.e, kid: 'skp-ob-2026-12', alg: 'RS256', use: 'sig' });
  });

  it('P3-07 recusa chave que não é PKCS#8 em base64', () => {
    expect(() => parseOpenBadgesPrivateKey('nao-e-uma-chave')).toThrow('OPENBADGES_SIGNING_KEY');
  });

  it('P3-07 recusa a chave Ed25519 do certificado', () => {
    expect(() => parseOpenBadgesPrivateKey(toBase64(generateKeyPairSync('ed25519').privateKey))).toThrow('RSA');
  });

  it('P3-07 recusa RSA com menos de 2048 bits', () => {
    const small = generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey;
    expect(() => parseOpenBadgesPrivateKey(toBase64(small))).toThrow('2048');
  });
});
