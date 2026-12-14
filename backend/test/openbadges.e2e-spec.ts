import { createPrivateKey, createPublicKey } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { decodeProtectedHeader } from 'jose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app';
import { buildCredential } from '../src/features/certificates/domain/openbadge';
import { signCredential, verifyCredential } from '../src/features/certificates/domain/vc-jwt';
import { DEV_OPENBADGES_SIGNING_KEY } from '../src/infra/config/domain/production-safety';

const API = 'https://api.skillproof.test';

describe('Open Badges: emissor, achievements e chave públicos', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  afterAll(() => app.close());

  it('P3-03 GET /v1/openbadges/issuer devolve o Profile do Skillproof sem login, com o id na própria URL', async () => {
    const res = await request(app.getHttpServer()).get('/v1/openbadges/issuer');

    expect(res.status).toBe(200);
    expect(res.type).toBe('application/json');
    expect(res.body).toStrictEqual({
      id: `${API}/v1/openbadges/issuer`,
      type: ['Profile'],
      name: 'Skillproof',
      url: process.env.FRONTEND_ORIGIN,
    });
  });

  it.each([
    ['ai-engineer', 'Skillproof AI Engineer'],
    ['full-stack', 'Skillproof Full Stack'],
    ['data-engineer', 'Skillproof Data Engineer'],
  ])('P3-04 GET /v1/openbadges/achievements/%s devolve o Achievement da trilha sem login', async (slug, name) => {
    const res = await request(app.getHttpServer()).get(`/v1/openbadges/achievements/${slug}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: `${API}/v1/openbadges/achievements/${slug}`, type: ['Achievement'], name });
    expect(res.body.description).toEqual(expect.any(String));
    expect(res.body.description.length).toBeGreaterThan(0);
    expect(res.body.criteria.narrative).toMatch(/teoria.*code challenge.*defesa/s);
  });

  it.each(['backend', 'AI_ENGINEER'])('P3-04 trilha inexistente (%s) responde 404 NOT_FOUND', async (slug) => {
    const res = await request(app.getHttpServer()).get(`/v1/openbadges/achievements/${slug}`);

    expect(res.status).toBe(404);
    expect(res.type).toBe('application/problem+json');
    expect(res.body).toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });

  it('P3-07 a chave pública RSA fica numa URL fixa e pública fora do /v1, sem a parte privada', async () => {
    const res = await request(app.getHttpServer()).get('/.well-known/skillproof-openbadges-key');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/jwk+json');
    const expected = createPublicKey(createPrivateKey({ key: Buffer.from(DEV_OPENBADGES_SIGNING_KEY, 'base64'), format: 'der', type: 'pkcs8' })).export({ format: 'jwk' });
    expect(res.body).toStrictEqual({ kty: 'RSA', n: expected.n, e: expected.e, kid: 'skp-ob-test', alg: 'RS256', use: 'sig' });
    expect((await request(app.getHttpServer()).get('/v1/.well-known/skillproof-openbadges-key')).status).toBe(404);
  });

  it('P3-07 o kid do VC-JWT aponta para essa URL e a chave publicada confere a assinatura', async () => {
    const urls = { publicApiUrl: API, webUrl: 'https://skillproof.test' };
    const now = Date.now();
    const credential = buildCredential({
      payload: {
        code: 'SKP-7F3K-Q9DM',
        name: 'Ana Ribeiro',
        track: 'AI_ENGINEER',
        scores: { theory: 87, challenge: 78, defense: 86, final: 83 },
        issuedAt: new Date(now - 60_000).toISOString(),
        expiresAt: new Date(now + 86_400_000).toISOString(),
        repoUrl: 'https://github.com/anaribeiro/skillproof-ai-engineer-7f3k',
        finalSha: 'a3f9c21e0b7d4c1f9a2e5b8c3d6f0a1b2c3d4e5f',
      },
      email: 'ana.ribeiro@example.com',
      salt: 'b0c4e2f19a7d3e58',
      urls,
    });
    const privateKey = createPrivateKey({ key: Buffer.from(DEV_OPENBADGES_SIGNING_KEY, 'base64'), format: 'der', type: 'pkcs8' });
    const jwt = await signCredential(credential, privateKey, urls);

    const kid = new URL(decodeProtectedHeader(jwt).kid!);
    expect(kid.origin).toBe(API);
    const res = await request(app.getHttpServer()).get(kid.pathname);
    expect(res.status).toBe(200);
    await expect(verifyCredential(jwt, createPublicKey({ key: res.body, format: 'jwk' }))).resolves.toMatchObject({ jti: credential.id });
  });
});
