import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import nock from 'nock';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app';
import { resetDb, waitFor, signupSession } from './support/helpers';
import { encryptedGhToken, mockProvision } from './support/github-mocks';

vi.setConfig({ testTimeout: 30_000 });

describe('DEMO-04 provisionar o desafio do modo demo', () => {
  const originalDemo = process.env.DEMO_MODE;
  const originalDemoOwner = process.env.DEMO_TEMPLATE_OWNER;
  let app: INestApplication;
  const prisma = new PrismaClient();
  let cookie: string;
  let attemptId: string;

  beforeAll(async () => {
    process.env.DEMO_MODE = 'true';
    process.env.DEMO_TEMPLATE_OWNER = 'CaioSeniuk';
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
    // Outra trilha que a do teste normal: no demo o desafio é o mesmo para qualquer uma.
    attemptId = (await prisma.attempt.create({ data: { userId, track: 'DATA_ENGINEER', status: 'CHALLENGE', theoryScore: 87, theoryTries: 1 } })).id;
    await prisma.githubAccount.create({ data: { userId, githubId: 1n, login: 'ana', tokenEncrypted: encryptedGhToken() } });
  });

  afterEach(() => {
    nock.cleanAll();
  });

  afterAll(async () => {
    nock.enableNetConnect();
    await resetDb(prisma);
    await app.close();
    await prisma.$disconnect();
    if (originalDemo === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = originalDemo;
    if (originalDemoOwner === undefined) delete process.env.DEMO_TEMPLATE_OWNER;
    else process.env.DEMO_TEMPLATE_OWNER = originalDemoOwner;
  });

  it('cria o repositório de CaioSeniuk/skillproof-template-demo (DEMO_TEMPLATE_OWNER), com a variante do demo, e mostra as etapas do demo', async () => {
    // O STEPS.md do template de demo usa os marcadores da variante do demo, não o {{topK}} do mock padrão.
    const gh = mockProvision({ template: 'demo', owner: 'CaioSeniuk', steps: 'Variante `{{variant}}` · seed `{{seed}}` · separador {{separator}}' });

    await request(app.getHttpServer()).post('/v1/attempts/current/challenge/start').set('Cookie', cookie).send({ acceptTerms: true });
    await waitFor(async () => (await prisma.challengeRun.findFirst({ where: { attemptId, provisionStatus: 'READY' } })) ?? false);

    expect(gh.repoName).toMatch(/^skillproof-demo-[0-9a-f]{4}$/);
    const files = Object.fromEntries(gh.treeBody!.tree.map((f) => [f.path, f.content]));
    const config = JSON.parse(files['skillproof.config.json']!);
    expect(['-', '_']).toContain(config.slug.separator);
    expect(config.retrieval).toBeUndefined();
    expect(files['STEPS.md']).toMatch(/separador [-_]/);

    const state = await request(app.getHttpServer()).get('/v1/attempts/current/challenge').set('Cookie', cookie).set('Accept-Language', 'pt-BR');
    expect(state.body.steps.map((s: { title: string }) => s.title)).toEqual(['Soma', 'Slug', 'Estatísticas']);
  });
});
