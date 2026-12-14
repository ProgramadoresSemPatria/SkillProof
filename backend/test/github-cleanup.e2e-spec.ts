import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import nock from 'nock';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app';
import { GithubCleanupService } from '../src/features/github/services/github-cleanup.service';
import { encryptToken } from '../src/features/github/token-crypto';
import { encryptedGhToken, tokenKey } from './support/github-mocks';
import { resetDb } from './support/helpers';

describe('limpeza do GitHub depois da última tentativa', () => {
  let app: INestApplication;
  let cleanup: GithubCleanupService;
  const prisma = new PrismaClient();
  let userId: string;

  beforeAll(async () => {
    nock.disableNetConnect();
    nock.enableNetConnect(/127\.0\.0\.1|localhost/);
    app = await createApp();
    await app.init();
    cleanup = app.get(GithubCleanupService);
  });

  beforeEach(async () => {
    await resetDb(prisma);
    userId = (await prisma.user.create({ data: { name: 'Ana', email: 'ana-clean@example.com', passwordHash: 'x' } })).id;
    await prisma.githubAccount.create({ data: { userId, githubId: 1n, login: 'ana', tokenEncrypted: encryptedGhToken() } });
  });

  afterEach(() => nock.cleanAll());

  afterAll(async () => {
    await resetDb(prisma);
    await app.close();
    await prisma.$disconnect();
  });

  async function attemptWithRun(status: 'FAILED' | 'CHALLENGE') {
    const attempt = await prisma.attempt.create({ data: { userId, track: 'AI_ENGINEER', status, challengeTries: 1 } });
    return prisma.challengeRun.create({
      data: { attemptId: attempt.id, tryNumber: 1, seed: '7f3a-91b2', variant: 'a', repoOwner: 'ana', repoName: 'skillproof-x', provisionStatus: 'READY', webhookId: 4242n, webhookSecretEnc: encryptToken('s', tokenKey()) },
    });
  }

  const revoke = () => nock('https://api.github.com').delete('/applications/test-client-id/token', { access_token: 'gho_ana' }).reply(204);

  it('sem tentativas: revoga o token e remove o vínculo', async () => {
    const token = revoke();

    expect(await cleanup.cleanup()).toBe(1);

    expect(token.isDone()).toBe(true);
    expect(await prisma.githubAccount.count()).toBe(0);
  });

  it('sem tentativa ativa: apaga o webhook, revoga o token e remove o vínculo', async () => {
    const run = await attemptWithRun('FAILED');
    const hook = nock('https://api.github.com').delete('/repos/ana/skillproof-x/hooks/4242').reply(204);
    const token = revoke();

    expect(await cleanup.cleanup()).toBe(1);

    expect(hook.isDone() && token.isDone()).toBe(true);
    expect(await prisma.githubAccount.count()).toBe(0);
    expect(await prisma.challengeRun.findUniqueOrThrow({ where: { id: run.id } })).toMatchObject({ webhookId: null, webhookSecretEnc: null });
  });

  it('com tentativa ativa: não mexe em nada', async () => {
    await attemptWithRun('CHALLENGE');

    expect(await cleanup.cleanup()).toBe(0);

    expect(await prisma.githubAccount.count()).toBe(1);
  });

  it('GitHub fora do ar: o vínculo fica para a próxima noite', async () => {
    await attemptWithRun('FAILED');
    nock('https://api.github.com').delete('/repos/ana/skillproof-x/hooks/4242').reply(503);

    expect(await cleanup.cleanup()).toBe(0);

    expect(await prisma.githubAccount.count()).toBe(1);
  });
});
