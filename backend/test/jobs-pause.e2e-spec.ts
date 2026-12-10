import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app';
import { JobsService } from '../src/jobs/jobs.service';

// Sem espera entre retries, para o teste não depender do backoff real.
const FAST_RETRY = { retryLimit: 2, retryDelay: 0, retryBackoff: false };

async function waitFor<T>(read: () => Promise<T | null>, timeoutMs = 20_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await read();
    if (value) {
      return value;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('timeout esperando o job');
}

describe('T27 fila pg-boss com pausa por falha externa', () => {
  let app: INestApplication;
  let jobs: JobsService;
  const prisma = new PrismaClient();
  const calls = new Map<string, number>();

  beforeAll(async () => {
    app = await createApp();
    await app.init();
    jobs = app.get(JobsService);

    // Falha sempre, exceto na execução `succeedOnCall`, quando informada.
    await jobs.work<{ attemptId: string; succeedOnCall?: number }>(
      'test.falha-externa',
      'AI_UNAVAILABLE',
      async ({ attemptId, succeedOnCall }) => {
        const n = (calls.get(attemptId) ?? 0) + 1;
        calls.set(attemptId, n);
        if (n !== succeedOnCall) {
          throw new Error('serviço de IA indisponível');
        }
      },
      { retry: FAST_RETRY, pollingIntervalSeconds: 0.5 },
    );
  });

  beforeEach(async () => {
    calls.clear();
    await prisma.adminAlert.deleteMany();
    await prisma.defenseSession.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.attempt.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.adminAlert.deleteMany();
    await prisma.defenseSession.deleteMany();
    await app.close();
    await prisma.$disconnect();
  });

  async function attemptInDefense(answerInMs: number) {
    const user = await prisma.user.create({ data: { name: 'Ana', email: 'ana@example.com', passwordHash: 'x' } });
    const attempt = await prisma.attempt.create({ data: { userId: user.id, track: 'FULL_STACK', status: 'DEFENSE', defenseTries: 1 } });
    const now = Date.now();
    await prisma.defenseSession.create({
      data: {
        attemptId: attempt.id,
        tryNumber: 1,
        unlockedAt: new Date(now - 60_000),
        startDeadlineAt: new Date(now + 86_400_000),
        startedAt: new Date(now - 30_000),
        totalQuestions: 6,
        turns: [],
        answerDeadlineAt: new Date(now + answerInMs),
      },
    });
    return attempt;
  }

  it('REV-06 ATT-09 ATT-10 job que falha 3 vezes pausa a tentativa, cria o alerta e congela os prazos', async () => {
    const attempt = await attemptInDefense(90_000);

    await jobs.send('test.falha-externa', { attemptId: attempt.id });
    const alert = await waitFor(() => prisma.adminAlert.findFirst({ where: { attemptId: attempt.id } }));

    expect(calls.get(attempt.id)).toBe(3);
    expect(alert.kind).toBe('AI_UNAVAILABLE');
    expect(alert.message).toContain('serviço de IA indisponível');
    const paused = await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(paused.status).toBe('PAUSED');
    expect(paused.pausedFrom).toBe('DEFENSE');
    const frozen = paused.frozenDeadlines as Array<{ name: string; remainingMs: number }>;
    expect(frozen.map((d) => d.name)).toEqual(['defense.answer']);
    expect(frozen[0]!.remainingMs).toBeGreaterThan(60_000);
    expect(frozen[0]!.remainingMs).toBeLessThanOrEqual(90_000);
    const defense = await prisma.defenseSession.findFirstOrThrow({ where: { attemptId: attempt.id } });
    expect(defense.deadlineVersion).toBe(1);
  });

  it('REV-06 job que volta a funcionar na 3ª execução não pausa a tentativa', async () => {
    const attempt = await attemptInDefense(90_000);

    await jobs.send('test.falha-externa', { attemptId: attempt.id, succeedOnCall: 3 });
    await waitFor(async () => ((calls.get(attempt.id) ?? 0) >= 3 ? true : null));
    await new Promise((resolve) => setTimeout(resolve, 500));

    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: attempt.id } })).status).toBe('DEFENSE');
    expect(await prisma.adminAlert.count()).toBe(0);
  });
});
