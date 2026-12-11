import { Inject, Injectable } from '@nestjs/common';
import { Prisma, type Attempt, type ChallengeRun } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { MAX_STAGE_TRIES } from '../attempts/domain/stage-tries';
import { currentAttempt } from '../attempts/user-state';
import { DomainError } from '../common/domain-error';
import type { AppConfig } from '../config/config';
import { APP_CONFIG } from '../config/config.module';
import { JobsService } from '../jobs/jobs.service';
import { CHALLENGE_PROVISION_QUEUE } from '../jobs/queues';
import { PrismaService } from '../prisma/prisma.service';
import { loadChallengeContent } from '../review/challenge-content';
import { decodeProvisionError, pickVariant, seedFrom } from './domain/provision';

export interface ProvisionJobData {
  attemptId: string;
  runId: string;
  retry?: number;
}

function unavailable(attempt: Attempt): DomainError {
  if (attempt.status === 'PAUSED') return new DomainError(409, 'ATTEMPT_PAUSED', 'Tentativa pausada');
  return new DomainError(409, 'INVALID_TRANSITION', 'Ação inválida para o estado atual', { status: attempt.status });
}

/** Desafio de código: início, nova tentativa de provisão e leitura do estado (CHAL-01..06). */
@Injectable()
export class ChallengeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jobs: JobsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private async attemptOf(userId: string): Promise<Attempt> {
    const attempt = await currentAttempt(this.prisma, userId);
    if (!attempt) throw new DomainError(404, 'NO_ACTIVE_ATTEMPT', 'Nenhuma tentativa');
    return attempt;
  }

  private lastRun(attemptId: string) {
    return this.prisma.challengeRun.findFirst({ where: { attemptId }, orderBy: { tryNumber: 'desc' } });
  }

  /** CHAL-01..02: aceita o termo e enfileira a provisão. Idempotente enquanto o desafio já começou. */
  async start(userId: string, body: unknown) {
    if ((body as { acceptTerms?: unknown } | undefined)?.acceptTerms !== true) {
      throw new DomainError(400, 'VALIDATION_FAILED', 'Dados inválidos', { fields: [{ field: 'acceptTerms', code: 'MUST_BE_TRUE' }] });
    }
    const attempt = await this.attemptOf(userId);
    if (attempt.status !== 'CHALLENGE') throw unavailable(attempt);
    // CHAL-01: sem GitHub conectado não há onde criar o repositório.
    if (!(await this.prisma.githubAccount.findUnique({ where: { userId } }))) {
      throw new DomainError(409, 'GITHUB_NOT_CONNECTED', 'Conecte o GitHub para iniciar o desafio');
    }

    const last = await this.lastRun(attempt.id);
    // Refação (CHAL-19, T43): só depois de o desafio anterior fechar.
    if (last && (!last.closedAt || last.tryNumber >= MAX_STAGE_TRIES)) return this.state(userId);
    if (last) throw unavailable(attempt);

    const seed = seedFrom(randomBytes(4));
    const variant = pickVariant(seed, loadChallengeContent(attempt.track).variants);
    try {
      const run = await this.prisma.$transaction(async (tx) => {
        await tx.attempt.update({ where: { id: attempt.id }, data: { challengeTries: 1 } });
        return tx.challengeRun.create({ data: { attemptId: attempt.id, tryNumber: 1, seed, variant: variant.id, provisionStatus: 'PENDING' } });
      });
      await this.enqueueProvision(run);
    } catch (error) {
      // Dois cliques ao mesmo tempo: vale a corrida que chegou primeiro (unique attemptId + tryNumber).
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) throw error;
    }
    return this.state(userId);
  }

  /** CHAL-06: nova tentativa de criar repositório e webhook; não gasta tentativa da etapa. */
  async retryProvision(userId: string) {
    const attempt = await this.attemptOf(userId);
    if (attempt.status !== 'CHALLENGE') throw unavailable(attempt);
    const run = await this.lastRun(attempt.id);
    if (!run || run.closedAt || run.provisionStatus !== 'FAILED') throw unavailable(attempt);

    const reset = await this.prisma.challengeRun.updateMany({ where: { id: run.id, provisionStatus: 'FAILED' }, data: { provisionStatus: 'PENDING', provisionError: null } });
    if (reset.count === 1) await this.enqueueProvision(run);
    return this.state(userId);
  }

  private enqueueProvision(run: ChallengeRun) {
    return this.jobs.send<ProvisionJobData>(CHALLENGE_PROVISION_QUEUE, { attemptId: run.attemptId, runId: run.id });
  }

  async state(userId: string) {
    const attempt = await this.attemptOf(userId);
    const [run, github] = await Promise.all([this.lastRun(attempt.id), this.prisma.githubAccount.findUnique({ where: { userId } })]);
    const now = new Date();
    const base = { maxTries: 2, githubLogin: github?.login ?? null, serverTime: now.toISOString() };
    if (!run) {
      return { ...base, status: 'NOT_STARTED', tryNumber: 0, repo: null, variant: null, deadlineAt: null, provisionError: null, currentStep: null, steps: [], lastPush: null, closed: null };
    }
    const status = run.provisionStatus === 'FAILED' ? 'PROVISION_FAILED' : run.provisionStatus === 'PENDING' ? 'PROVISIONING' : 'IN_PROGRESS';
    return {
      ...base,
      status,
      tryNumber: run.tryNumber,
      repo: run.repoOwner && run.repoName && run.repoUrl ? { owner: run.repoOwner, name: run.repoName, fullName: `${run.repoOwner}/${run.repoName}`, url: run.repoUrl } : null,
      variant: run.variant,
      deadlineAt: run.deadlineAt?.toISOString() ?? null,
      provisionError: decodeProvisionError(run.provisionError),
      currentStep: status === 'IN_PROGRESS' ? run.currentStep : null,
      steps: [],
      lastPush: null,
      closed: null,
    };
  }
}
