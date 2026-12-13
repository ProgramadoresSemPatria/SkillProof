import { Inject, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config';
import { JobsService } from '../jobs/jobs.service';
import { CHALLENGE_EVALUATE_STEP_QUEUE } from '../jobs/queues';
import { PrismaService } from '../prisma/prisma.service';
import { encryptToken } from './token-crypto';

export const GITHUB_SCOPES = ['public_repo', 'admin:repo_hook'];
const GITHUB_TIMEOUT_MS = 10_000;

export type LinkResult = 'connected' | 'GITHUB_OAUTH_FAILED' | 'GITHUB_IN_USE';

@Injectable()
export class GithubOAuthService {
  private readonly logger = new Logger(GithubOAuthService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly jobs: JobsService,
  ) {}

  authorizeUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.config.github.clientId,
      redirect_uri: this.config.github.callbackUrl,
      scope: GITHUB_SCOPES.join(' '),
      state,
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  /** GH-02..04: troca o code, lê o usuário do GitHub e vincula; nada é gravado em caso de falha. */
  async link(userId: string, code: string): Promise<LinkResult> {
    const githubUser = await this.fetchGithubUser(code);
    if (!githubUser) {
      return 'GITHUB_OAUTH_FAILED';
    }

    const githubId = BigInt(githubUser.id);
    const owner = await this.prisma.githubAccount.findUnique({ where: { githubId } });
    if (owner && owner.userId !== userId) {
      return 'GITHUB_IN_USE';
    }

    // Token novo: some a marca de recusado (CHAL-06).
    const data = { githubId, login: githubUser.login, tokenEncrypted: encryptToken(githubUser.token, this.config.github.tokenKey), tokenRevokedAt: null };
    try {
      await this.prisma.githubAccount.upsert({ where: { userId }, create: { userId, ...data }, update: data });
    } catch (error) {
      // Corrida: outro usuário vinculou o mesmo githubId entre a leitura e a escrita.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return 'GITHUB_IN_USE';
      }
      throw error;
    }
    // O vínculo já valeu: falhar ao enfileirar não desfaz a conexão. O tempo-limite do pipeline reavalia depois.
    await this.reevaluatePending(userId).catch((error: unknown) => this.logger.warn(`envios pendentes não reenfileirados para ${userId}: ${error instanceof Error ? error.message : String(error)}`));
    return 'connected';
  }

  /**
   * CHAL-06: um envio que esperava o pipeline pode ter parado num 401 do token antigo. Com o token novo, a
   * avaliação volta à fila agora, sem esperar o tempo-limite do pipeline. A avaliação é idempotente:
   * um envio já decidido não muda.
   */
  private async reevaluatePending(userId: string) {
    const pending = await this.prisma.stepSubmission.findMany({
      where: { status: 'PENDING_PIPELINE', challengeRun: { closedAt: null, attempt: { userId, status: 'CHALLENGE' } } },
      select: { id: true, challengeRun: { select: { attemptId: true } } },
    });
    for (const submission of pending) {
      await this.jobs.send(CHALLENGE_EVALUATE_STEP_QUEUE, { attemptId: submission.challengeRun.attemptId, submissionId: submission.id });
    }
  }

  private async fetchGithubUser(code: string): Promise<{ id: number; login: string; token: string } | null> {
    try {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: this.config.github.clientId,
          client_secret: this.config.github.clientSecret,
          code,
          redirect_uri: this.config.github.callbackUrl,
        }),
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      });
      const tokenBody = (await tokenRes.json()) as { access_token?: string; scope?: string };
      const granted = (tokenBody.scope ?? '').split(/[,\s]+/);
      if (!tokenRes.ok || !tokenBody.access_token || !GITHUB_SCOPES.every((s) => granted.includes(s))) {
        return null;
      }

      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${tokenBody.access_token}`,
          'User-Agent': 'SkillProof',
        },
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      });
      const user = (await userRes.json()) as { id?: number; login?: string };
      if (!userRes.ok || typeof user.id !== 'number' || typeof user.login !== 'string') {
        return null;
      }
      return { id: user.id, login: user.login, token: tokenBody.access_token };
    } catch {
      return null;
    }
  }
}
