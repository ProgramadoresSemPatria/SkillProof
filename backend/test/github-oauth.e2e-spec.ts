import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import nock from 'nock';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app';
import { decryptToken } from '../src/github/token-crypto';

const TOKEN_KEY = Buffer.from(process.env.GITHUB_TOKEN_KEY!, 'base64');

function cookieHeader(cookies: string[]): string {
  return cookies.map((c) => c.split(';')[0]).join('; ');
}

describe('T26 conectar GitHub (OAuth)', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();
  let session: string;
  let userId: string;

  beforeAll(async () => {
    nock.disableNetConnect();
    nock.enableNetConnect(/127\.0\.0\.1|localhost/);
    app = await createApp();
    await app.init();
  });

  beforeEach(async () => {
    await prisma.githubAccount.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.timelineEvent.deleteMany();
    await prisma.attempt.deleteMany();
    await prisma.user.deleteMany();
    const res = await request(app.getHttpServer())
      .post('/v1/auth/signup')
      .send({ name: 'Ana', email: 'ana@example.com', password: 'correct-horse-9' });
    session = cookieHeader(res.get('Set-Cookie') ?? []);
    userId = res.body.user.id;
  });

  afterEach(() => {
    nock.cleanAll();
  });

  afterAll(async () => {
    nock.enableNetConnect();
    // Os outros specs apagam `user` sem conhecer GithubAccount (FK).
    await prisma.githubAccount.deleteMany();
    await app.close();
    await prisma.$disconnect();
  });

  /** Inicia o OAuth e devolve o `state` e o cookie de sessão + state. */
  async function connect(): Promise<{ state: string; cookies: string }> {
    const res = await request(app.getHttpServer()).get('/v1/github/connect').set('Cookie', session);
    const state = new URL(res.headers.location!).searchParams.get('state')!;
    return { state, cookies: `${session}; ${cookieHeader(res.get('Set-Cookie') ?? [])}` };
  }

  function callback(cookies: string, query: Record<string, string>) {
    return request(app.getHttpServer()).get('/v1/github/callback').query(query).set('Cookie', cookies);
  }

  function mockGithub(user: { id: number; login: string }, scope = 'admin:repo_hook,public_repo') {
    nock('https://github.com')
      .post('/login/oauth/access_token', (body) => body.code === 'good-code' && body.client_id === 'test-client-id')
      .reply(200, { access_token: 'gho_secret', scope, token_type: 'bearer' });
    nock('https://api.github.com').get('/user').matchHeader('authorization', 'Bearer gho_secret').reply(200, user);
  }

  it('GH-01 connect redireciona ao GitHub com os escopos public_repo e admin:repo_hook e um state em cookie httpOnly', async () => {
    const res = await request(app.getHttpServer()).get('/v1/github/connect').set('Cookie', session);

    expect(res.status).toBe(302);
    const location = new URL(res.headers.location!);
    expect(location.origin + location.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(location.searchParams.get('scope')!.split(' ').sort()).toEqual(['admin:repo_hook', 'public_repo']);
    expect(location.searchParams.get('client_id')).toBe('test-client-id');
    const state = location.searchParams.get('state')!;
    expect(state.length).toBeGreaterThanOrEqual(32);
    const stateCookie = (res.get('Set-Cookie') ?? []).find((c) => c.startsWith('github_oauth_state='))!;
    expect(stateCookie).toContain(`github_oauth_state=${state}`);
    expect(stateCookie).toMatch(/HttpOnly/i);

    const anonymous = await request(app.getHttpServer()).get('/v1/github/connect');
    expect(anonymous.status).toBe(401);
  });

  it('GH-02 callback com sucesso vincula o login e guarda o token criptografado (AES-256-GCM)', async () => {
    mockGithub({ id: 4242, login: 'ana-dev' });
    const { state, cookies } = await connect();

    const res = await callback(cookies, { code: 'good-code', state });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('http://localhost:3000/dashboard?github=connected');
    const account = await prisma.githubAccount.findUniqueOrThrow({ where: { userId } });
    expect(account.githubId).toBe(4242n);
    expect(account.login).toBe('ana-dev');
    expect(Buffer.from(account.tokenEncrypted).includes('gho_secret')).toBe(false);
    expect(decryptToken(account.tokenEncrypted, TOKEN_KEY)).toBe('gho_secret');

    const me = await request(app.getHttpServer()).get('/v1/me').set('Cookie', session);
    expect(me.body.github).toEqual({ login: 'ana-dev' });
  });

  it.each([
    ['negado pelo usuário', (state: string) => ({ error: 'access_denied', state })],
    ['state diferente do cookie', () => ({ code: 'good-code', state: 'forjado' })],
    ['troca do code falha', (state: string) => ({ code: 'bad-code', state })],
  ])('GH-03 OAuth %s: conta segue sem vínculo e redireciona com GITHUB_OAUTH_FAILED', async (_case, query) => {
    nock('https://github.com').post('/login/oauth/access_token').optionally().reply(200, { error: 'bad_verification_code' });
    const { state, cookies } = await connect();

    const res = await callback(cookies, query(state));

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('http://localhost:3000/dashboard?github=error&code=GITHUB_OAUTH_FAILED');
    expect(await prisma.githubAccount.count()).toBe(0);
  });

  it('GH-03 escopos concedidos incompletos contam como falha do OAuth', async () => {
    mockGithub({ id: 4242, login: 'ana-dev' }, 'public_repo');
    const { state, cookies } = await connect();

    const res = await callback(cookies, { code: 'good-code', state });

    expect(res.headers.location).toBe('http://localhost:3000/dashboard?github=error&code=GITHUB_OAUTH_FAILED');
    expect(await prisma.githubAccount.count()).toBe(0);
  });

  it('GH-04 conta do GitHub já vinculada a outro usuário é recusada com GITHUB_IN_USE', async () => {
    const other = await prisma.user.create({ data: { name: 'Bia', email: 'bia@example.com', passwordHash: 'x' } });
    await prisma.githubAccount.create({ data: { userId: other.id, githubId: 4242n, login: 'ana-dev', tokenEncrypted: Buffer.from('x') } });
    mockGithub({ id: 4242, login: 'ana-dev' });
    const { state, cookies } = await connect();

    const res = await callback(cookies, { code: 'good-code', state });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('http://localhost:3000/dashboard?github=error&code=GITHUB_IN_USE');
    expect(await prisma.githubAccount.findUnique({ where: { userId } })).toBeNull();
    expect((await prisma.githubAccount.findUniqueOrThrow({ where: { userId: other.id } })).login).toBe('ana-dev');
  });
});
