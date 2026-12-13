import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../../infra/prisma/prisma.service';

/** Issue #59: remove refresh tokens revogados/expirados para a tabela não crescer sem limite. */
@Injectable()
export class RefreshTokenCleanupService {
  private readonly logger = new Logger(RefreshTokenCleanupService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupExpiredRefreshTokens(): Promise<number> {
    // Só alcança tokens já consumidos (revokedAt) ou vencidos (expiresAt no
    // passado); nunca um token ativo. Rotação e logout gravam revokedAt numa
    // transação própria antes deste DELETE rodar, então não há corrida.
    const { count } = await this.prisma.refreshToken.deleteMany({
      where: { OR: [{ revokedAt: { not: null } }, { expiresAt: { lt: new Date() } }] },
    });
    if (count > 0) this.logger.log(`Removidos ${count} refresh tokens revogados/expirados`);
    return count;
  }
}
