import { createPublicKey } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { decodeJwt } from 'jose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app';
import { identityHash } from '../src/features/certificates/domain/openbadge';
import { canonicalize, hashPayload, signPayload } from '../src/features/certificates/domain/signing';
import { verifyCredential } from '../src/features/certificates/domain/vc-jwt';
import { IssueService } from '../src/features/certificates/services/issue.service';
import { SigningKeyService } from '../src/features/certificates/services/signing-key.service';
import { resetDb, seedDefense, signupSession } from './support/helpers';

const cookiesOf = (res: request.Response) => (res.get('Set-Cookie') ?? []).map((c) => c.split(';')[0]).join('; ');

const API = 'https://api.skillproof.test';
// Com maiúsculas, como alguém digita no cadastro: o hash usa o e-mail em minúsculas (P3-06).
const EMAIL = 'Ana.Ribeiro@Example.com';

describe('GET /v1/certificates/mine/openbadge', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();
  let ownerCookie: string;
  let emptyCookie: string;
  let code: string;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
    await resetDb(prisma);
    ownerCookie = cookiesOf(await signupSession(app, { name: 'Ana Ribeiro', email: EMAIL, password: 'correct-horse-9' }));
    emptyCookie = cookiesOf(await signupSession(app, { name: 'Bia', email: 'bia@example.com', password: 'correct-horse-9' }));
    const owner = await prisma.user.findFirstOrThrow({ where: { name: 'Ana Ribeiro' } });
    const { attempt } = await seedDefense(prisma, owner.id, { attempt: { status: 'APPROVED', defenseScore: 86, finalScore: 83 } });
    await app.get(IssueService).issue({ attemptId: attempt.id });
    code = (await prisma.certificate.findUniqueOrThrow({ where: { attemptId: attempt.id } })).code;
  });

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
    await prisma.$disconnect();
  });

  const exportBadge = (cookie = ownerCookie) =>
    request(app.getHttpServer()).get('/v1/certificates/mine/openbadge').set('Cookie', cookie);

  const publishedKey = async () =>
    createPublicKey({ key: (await request(app.getHttpServer()).get('/.well-known/skillproof-openbadges-key')).body, format: 'jwk' });

  it('P3-02 certificado válido: devolve o VC-JWT, que confere com a chave publicada, e a credencial', async () => {
    const cert = await prisma.certificate.findUniqueOrThrow({ where: { code } });

    const res = await exportBadge();

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('private, no-store');
    const { jwt, credential } = res.body;
    expect(credential).toMatchObject({
      type: ['VerifiableCredential', 'OpenBadgeCredential'],
      issuer: { id: `${API}/v1/openbadges/issuer` },
      validFrom: cert.issuedAt.toISOString(),
      validUntil: cert.expiresAt.toISOString(),
      credentialSubject: {
        id: expect.stringMatching(/^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/),
        achievement: { id: `${API}/v1/openbadges/achievements/ai-engineer`, name: 'Skillproof AI Engineer' },
      },
    });
    expect(credential).not.toHaveProperty('credentialStatus');

    const claims = await verifyCredential(jwt, await publishedKey());
    expect(claims).toMatchObject(credential);
    expect(claims.sub).toBe(credential.credentialSubject.id);
    expect(claims.jti).toBe(credential.id);
  });

  it('P3-02 o credentialSubject.id é o mesmo em dois exports do mesmo certificado', async () => {
    const [first, second] = [(await exportBadge()).body.credential, (await exportBadge()).body.credential];
    expect(second.credentialSubject.id).toBe(first.credentialSubject.id);
    expect(second.id).toBe(first.id);
  });

  it('P3-06 identifica o candidato pelo hash do e-mail em minúsculas com salt, nunca pelo e-mail, e aponta a evidência para /verify', async () => {
    const res = await exportBadge();
    const [identity] = res.body.credential.credentialSubject.identifier;

    expect(identity).toMatchObject({ type: 'IdentityObject', hashed: true, identityType: 'emailAddress' });
    expect(identity.identityHash).toBe(identityHash(EMAIL.toLowerCase(), identity.salt));
    expect(JSON.stringify(res.body).toLowerCase()).not.toContain(EMAIL.toLowerCase());
    expect(decodeJwt(res.body.jwt)).not.toHaveProperty('email');
    expect(res.body.credential.evidence).toEqual([
      expect.objectContaining({ id: `${process.env.FRONTEND_ORIGIN}/verify/${code}`, type: ['Evidence'] }),
    ]);
  });

  it('P3-05 certificado revogado: 409 CERTIFICATE_NOT_EXPORTABLE, sem credencial', async () => {
    await prisma.certificate.update({ where: { code }, data: { revokedAt: new Date(), revokeReason: 'Defesa feita por outra pessoa.' } });
    try {
      const res = await exportBadge();
      expect(res.status).toBe(409);
      expect(res.type).toBe('application/problem+json');
      expect(res.body).toMatchObject({ status: 409, code: 'CERTIFICATE_NOT_EXPORTABLE', details: { status: 'REVOKED' } });
      expect(res.body).not.toHaveProperty('jwt');
      expect(res.body).not.toHaveProperty('credential');
    } finally {
      await prisma.certificate.update({ where: { code }, data: { revokedAt: null, revokeReason: null } });
    }
  });

  it('P3-05 certificado expirado: 409 CERTIFICATE_NOT_EXPORTABLE', async () => {
    const original = await prisma.certificate.findUniqueOrThrow({ where: { code } });
    const expiresAt = new Date(Date.now() - 1000);
    const payload = { ...(original.payload as object), expiresAt: expiresAt.toISOString() };
    const canonical = canonicalize(payload as never);
    await prisma.certificate.update({
      where: { code },
      data: { payload, payloadHash: hashPayload(canonical), signature: signPayload(canonical, app.get(SigningKeyService).privateKey), expiresAt },
    });
    try {
      const res = await exportBadge();
      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ code: 'CERTIFICATE_NOT_EXPORTABLE', details: { status: 'EXPIRED' } });
    } finally {
      await prisma.certificate.update({
        where: { code },
        data: { payload: original.payload as object, payloadHash: original.payloadHash, signature: original.signature, expiresAt: original.expiresAt },
      });
    }
  });

  it('P3-05 certificado com assinatura inválida: 409 CERTIFICATE_NOT_EXPORTABLE', async () => {
    const original = await prisma.certificate.findUniqueOrThrow({ where: { code } });
    await prisma.certificate.update({ where: { code }, data: { payload: { ...(original.payload as object), name: 'Outra Pessoa' } } });
    try {
      const res = await exportBadge();
      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ code: 'CERTIFICATE_NOT_EXPORTABLE', details: { status: 'INVALID_SIGNATURE' } });
      expect(JSON.stringify(res.body)).not.toContain('Outra Pessoa');
    } finally {
      await prisma.certificate.update({ where: { code }, data: { payload: original.payload as object } });
    }
  });

  it('P3-05 usuário sem certificado: 404 CERTIFICATE_NOT_FOUND', async () => {
    const res = await exportBadge(emptyCookie);
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ status: 404, code: 'CERTIFICATE_NOT_FOUND' });
  });

  it('P3-05 sem sessão: 401', async () => {
    expect((await request(app.getHttpServer()).get('/v1/certificates/mine/openbadge')).status).toBe(401);
  });
});
