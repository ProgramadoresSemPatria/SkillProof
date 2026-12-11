import type { ExecutionContext, INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app';
import { AdminGuard } from '../src/auth/guards';

function fakeContext(user: { sub: string; role: 'USER' | 'ADMIN' } | undefined): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('auth guards', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  beforeEach(async () => {
    await prisma.refreshToken.deleteMany();
    await prisma.timelineEvent.deleteMany();
    await prisma.attempt.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('AUTH-07 GET /v1/me sem cookie recusa com 401 UNAUTHENTICATED', async () => {
    const res = await request(app.getHttpServer()).get('/v1/me');

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHENTICATED');
  });

  it('AUTH-07 GET /v1/me com access_token inválido recusa com 401', async () => {
    const res = await request(app.getHttpServer()).get('/v1/me').set('Cookie', 'access_token=token-invalido');

    expect(res.status).toBe(401);
  });

  it('AUTH-07 GET /v1/me com sessão válida devolve o usuário', async () => {
    const signup = await request(app.getHttpServer())
      .post('/v1/auth/signup')
      .send({ name: 'Ana', email: 'ana@example.com', password: 'correct-horse-9' });
    const cookies = signup.headers['set-cookie'] as unknown as string[];
    const accessToken = cookies.find((c) => c.startsWith('access_token='))!.split(';')[0]!.split('=')[1];

    const res = await request(app.getHttpServer()).get('/v1/me').set('Cookie', `access_token=${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'Ana', email: 'ana@example.com' });
  });

  it('ADM-05 AdminGuard recusa usuário comum com 403 FORBIDDEN', () => {
    const guard = new AdminGuard();
    expect(() => guard.canActivate(fakeContext({ sub: '1', role: 'USER' }))).toThrow(
      expect.objectContaining({ status: 403, code: 'FORBIDDEN' }),
    );
  });

  it('ADM-05 AdminGuard aceita usuário ADMIN', () => {
    const guard = new AdminGuard();
    expect(guard.canActivate(fakeContext({ sub: '1', role: 'ADMIN' }))).toBe(true);
  });
});
