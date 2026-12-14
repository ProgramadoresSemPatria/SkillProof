import { generateKeyPairSync } from 'node:crypto';
import { decodeJwt, decodeProtectedHeader } from 'jose';
import { describe, expect, it } from 'vitest';
import { buildCredential } from './openbadge';
import type { CertificatePayload } from './payload';
import { openBadgesKeyUrl, signCredential, verifyCredential } from './vc-jwt';

const urls = { publicApiUrl: 'https://api.skillproof.example', webUrl: 'https://skillproof.example' };

const DAY_MS = 24 * 60 * 60 * 1000;
const now = Date.now();

// Datas em volta de agora: o JWT confere `nbf` e `exp` contra o relógio.
const payload: CertificatePayload = {
  code: 'SKP-7F3K-Q9DM',
  name: 'Ana Ribeiro',
  track: 'AI_ENGINEER',
  scores: { theory: 87, challenge: 78, defense: 86, final: 83 },
  issuedAt: new Date(now - DAY_MS).toISOString(),
  expiresAt: new Date(now + 730 * DAY_MS).toISOString(),
  repoUrl: 'https://github.com/anaribeiro/skillproof-ai-engineer-7f3k',
  finalSha: 'a3f9c21e0b7d4c1f9a2e5b8c3d6f0a1b2c3d4e5f',
};

const credential = buildCredential({ payload, email: 'ana.ribeiro@example.com', salt: 'b0c4e2f19a7d3e58', urls });

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });

const toBase64Url = (value: unknown) => Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');

describe('VC-JWT do Open Badges', () => {
  it('P3-02 o JWT assinado confere com a chave pública e devolve a credencial', async () => {
    const jwt = await signCredential(credential, privateKey, urls);
    const verified = await verifyCredential(jwt, publicKey);
    expect(verified).toMatchObject(credential);
  });

  it('P3-02 a verificação falha com a credencial alterada', async () => {
    const jwt = await signCredential(credential, privateKey, urls);
    const [header, , signature] = jwt.split('.');
    const tampered = {
      ...decodeJwt(jwt),
      credentialSubject: { ...credential.credentialSubject, id: 'urn:uuid:00000000-0000-5000-8000-000000000000' },
    };
    await expect(verifyCredential(`${header}.${toBase64Url(tampered)}.${signature}`, publicKey)).rejects.toThrow();
  });

  it('P3-02 a verificação falha com outra chave', async () => {
    const jwt = await signCredential(credential, privateKey, urls);
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey;
    await expect(verifyCredential(jwt, other)).rejects.toThrow();
  });

  it('P3-07 o cabeçalho tem só alg RS256, typ JWT e kid com a URL da chave do Open Badges', async () => {
    const jwt = await signCredential(credential, privateKey, urls);
    expect(decodeProtectedHeader(jwt)).toStrictEqual({
      alg: 'RS256',
      typ: 'JWT',
      kid: 'https://api.skillproof.example/.well-known/skillproof-openbadges-key',
    });
    expect(openBadgesKeyUrl(urls)).toBe('https://api.skillproof.example/.well-known/skillproof-openbadges-key');
  });

  it('P3-07 recusa assinar com uma chave que não é RSA privada', async () => {
    const ed25519 = generateKeyPairSync('ed25519').privateKey;
    await expect(signCredential(credential, ed25519, urls)).rejects.toThrow();
    await expect(signCredential(credential, publicKey, urls)).rejects.toThrow();
  });

  it('P3-02 iss, sub, jti, nbf e exp batem com a credencial, que é o payload sem claim vc', async () => {
    const jwt = await signCredential(credential, privateKey, urls);
    const claims = decodeJwt(jwt);
    expect(claims.iss).toBe(credential.issuer.id);
    expect(claims.sub).toBe(credential.credentialSubject.id);
    expect(claims.jti).toBe(credential.id);
    expect(claims.nbf).toBe(Math.floor(Date.parse(credential.validFrom) / 1000));
    expect(claims.exp).toBe(Math.floor(Date.parse(credential.validUntil) / 1000));
    expect(claims).not.toHaveProperty('vc');
    expect(claims).toMatchObject(credential);
  });
});
