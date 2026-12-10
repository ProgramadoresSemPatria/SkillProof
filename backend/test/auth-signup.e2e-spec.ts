import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { HashingService } from '../src/auth/hashing.service';
import { SignupService } from '../src/auth/signup.service';
import { createApp } from '../src/create-app';

describe('auth signup', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  beforeEach(async () => {
    await prisma.refreshToken.deleteMany();
    await prisma.attempt.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  function signup(body: Record<string, unknown>) {
    return request(app.getHttpServer()).post('/v1/auth/signup').send(body);
  }

  it('AUTH-01 cria a conta e autentica (201, Me e cookies de sessão)', async () => {
    const res = await signup({ name: 'Ana', email: 'ana@example.com', password: '12345678' });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Ana', email: 'ana@example.com', role: 'USER' });
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('access_token='))).toBe(true);
    expect(cookies.some((c) => c.startsWith('refresh_token='))).toBe(true);
  });

  it('AUTH-02 recusa e-mail já cadastrado com 409 EMAIL_TAKEN', async () => {
    await signup({ name: 'Ana', email: 'dup@example.com', password: '12345678' });

    const res = await signup({ name: 'Outra', email: 'dup@example.com', password: '87654321' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_TAKEN');
  });

  it('AUTH-02 uma corrida de cadastro com o mesmo e-mail só aceita um', async () => {
    const payload = { name: 'Ana', email: 'corrida@example.com', password: '12345678' };
    const [a, b] = await Promise.all([signup(payload), signup(payload)]);

    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  it('AUTH-03 recusa senha com menos de 8 caracteres indicando o mínimo', async () => {
    const res = await signup({ name: 'Ana', email: 'curta@example.com', password: '1234567' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('PASSWORD_TOO_SHORT');
    expect(res.body.details).toEqual({ minLength: 8 });
  });

  it('AUTH-04 armazena a senha só como hash argon2id', async () => {
    await signup({ name: 'Ana', email: 'hash@example.com', password: '12345678' });

    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'hash@example.com' } });
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(user.passwordHash).not.toContain('12345678');
  });

  it('AUTH-01 uma falha ao emitir a sessão não deixa o usuário persistido', async () => {
    const failingSession = { issueSession: () => Promise.reject(new Error('falha simulada ao emitir sessão')) };
    const signupService = new SignupService(prisma as never, new HashingService(), failingSession as never);

    await expect(
      signupService.signup({ name: 'Ana', email: 'rollback@example.com', password: '12345678' }),
    ).rejects.toThrow('falha simulada ao emitir sessão');

    const user = await prisma.user.findUnique({ where: { email: 'rollback@example.com' } });
    expect(user).toBeNull();
  });
});
