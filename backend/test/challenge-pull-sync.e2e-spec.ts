import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import nock from 'nock';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app';
import { encryptedGhToken, mockEvaluation } from './support/github-mocks';
import { resetDb, signupSession, waitFor } from './support/helpers';

vi.setConfig({ testTimeout: 30_000 });

const BASE = 'c'.repeat(40);
const SHA = '1'.repeat(40);
const ROOT = '/repos/ana/skillproof-ai-engineer-7f3a';

describe('sem webhook a plataforma busca o push e o pipeline no GitHub', () => {
  const originalUrl = process.env.PUBLIC_API_URL;
  let app: INestApplication;
  const prisma = new PrismaClient();
  let cookie: string;
  let runId: string;

  beforeAll(async () => {
    process.env.PUBLIC_API_URL = 'http://localhost:3001';
    nock.disableNetConnect();
    nock.enableNetConnect(/127\.0\.0\.1|localhost/);
    app = await createApp();
    await app.init();
  });

  beforeEach(async () => {
    await resetDb(prisma);
    const signup = await signupSession(app, { name: 'Ana', email: 'ana@example.com', password: 'correct-horse-9' });
    cookie = (signup.get('Set-Cookie') ?? []).map((c) => c.split(';')[0]).join('; ');
    const userId = signup.body.user.id;
    await prisma.githubAccount.create({ data: { userId, githubId: 1n, login: 'ana', tokenEncrypted: encryptedGhToken() } });
    const attempt = await prisma.attempt.create({ data: { userId, track: 'AI_ENGINEER', status: 'CHALLENGE', theoryScore: 87, theoryTries: 1, challengeTries: 1 } });
    runId = (
      await prisma.challengeRun.create({
        data: { attemptId: attempt.id, tryNumber: 1, seed: '7f3a-91b2', variant: 'a', repoOwner: 'ana', repoName: 'skillproof-ai-engineer-7f3a', repoUrl: 'https://github.com/ana/skillproof-ai-engineer-7f3a', baseSha: BASE, provisionStatus: 'READY', deadlineAt: new Date(Date.now() + 3_000_000), deadlineVersion: 1 },
      })
    ).id;
  });

  afterEach(() => nock.cleanAll());

  afterAll(async () => {
    nock.enableNetConnect();
    await resetDb(prisma);
    await app.close();
    await prisma.$disconnect();
    if (originalUrl === undefined) delete process.env.PUBLIC_API_URL;
    else process.env.PUBLIC_API_URL = originalUrl;
  });

  it('a consulta do web acha o push da branch e grava o pipeline do GitHub, sem webhook e sem decidir etapa', async () => {
    nock('https://api.github.com').get(ROOT).reply(200, { default_branch: 'main' });
    nock('https://api.github.com').get(`${ROOT}/branches/main`).reply(200, { commit: { sha: SHA } });
    mockEvaluation(BASE, SHA, { run: { status: 'in_progress', conclusion: null, createdAt: new Date().toISOString() } });

    const get = () => request(app.getHttpServer()).get('/v1/attempts/current/challenge').set('Cookie', cookie);
    expect((await get()).body.lastPush).toBeNull();

    const push = await waitFor(async () => (await prisma.push.findFirst({ where: { challengeRunId: runId, sha: SHA, pipeline: { not: undefined } } }))?.pipeline ?? null);
    expect(push).toEqual({ status: 'RUNNING', steps: [] });
    expect((await get()).body.lastPush).toMatchObject({ sha: SHA, pipeline: { status: 'RUNNING' } });
    expect(await prisma.stepSubmission.count()).toBe(0);
    expect(await prisma.challengeRun.findUniqueOrThrow({ where: { id: runId } })).toMatchObject({ stepsDone: 0, currentStep: 1 });
  });

  it('GitHub fora do ar não derruba a consulta nem cria push', async () => {
    nock('https://api.github.com').get(ROOT).reply(500, { message: 'boom' });
    const res = await request(app.getHttpServer()).get('/v1/attempts/current/challenge').set('Cookie', cookie);
    expect(res.status).toBe(200);
    await new Promise((r) => setTimeout(r, 300));
    expect(await prisma.push.count()).toBe(0);
  });
});
