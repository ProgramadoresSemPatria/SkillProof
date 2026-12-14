import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { AppConfig } from '../../../infra/config/config';
import { APP_CONFIG } from '../../../infra/config/config.module';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { GithubApiError } from '../github-error';
import { decryptToken } from '../token-crypto';
import { GithubOAuthService } from './oauth.service';
import { GithubService } from './github.service';

/**
 * O token do candidato escreve em todos os repositórios públicos dele (`public_repo`) e o webhook do desafio
 * continua apontando para a API. Quando o usuário não tem mais tentativa ativa, a limpeza remove os webhooks,
 * revoga o token no GitHub e apaga o vínculo; uma nova tentativa pede a conexão de novo (CHAL-01).
 */
@Injectable()
export class GithubCleanupService {
  private readonly logger = new Logger(GithubCleanupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
    private readonly oauth: GithubOAuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_4AM)
  async cleanup(): Promise<number> {
    const accounts = await this.prisma.githubAccount.findMany({
      where: { user: { attempts: { some: {}, none: { status: { notIn: ['APPROVED', 'FAILED'] } } } } },
    });
    let done = 0;
    for (const account of accounts) {
      try {
        await this.release(account);
        done++;
      } catch (error) {
        // Fica para a próxima noite (GitHub fora do ar, por exemplo); o vínculo só some depois de tudo revogado.
        this.logger.warn(`limpeza do GitHub do usuário ${account.userId} adiada: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    return done;
  }

  private async release(account: { userId: string; tokenEncrypted: Uint8Array }) {
    const token = decryptToken(account.tokenEncrypted, this.config.github.tokenKey);
    const runs = await this.prisma.challengeRun.findMany({ where: { attempt: { userId: account.userId }, webhookId: { not: null } } });
    for (const run of runs) {
      try {
        if (run.repoOwner && run.repoName) await this.github.deleteWebhook(token, run.repoOwner, run.repoName, Number(run.webhookId));
      } catch (error) {
        // Repositório apagado ou token já revogado pelo candidato: não há webhook que a API alcance.
        if (!(error instanceof GithubApiError && (error.kind === 'NOT_FOUND' || error.kind === 'UNAUTHORIZED'))) throw error;
      }
      // Sem o segredo, uma entrega que ainda chegue falha na assinatura (401).
      await this.prisma.challengeRun.update({ where: { id: run.id }, data: { webhookId: null, webhookSecretEnc: null } });
    }
    await this.oauth.revokeToken(token);
    await this.prisma.githubAccount.delete({ where: { userId: account.userId } });
  }
}
