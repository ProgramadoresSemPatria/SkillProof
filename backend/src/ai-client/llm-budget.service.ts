import { Inject, Injectable } from '@nestjs/common';
import type { AppConfig } from '../config/config';
import { APP_CONFIG } from '../config/config.module';
import { PauseAttemptService } from '../jobs/pause-attempt.service';
import { PrismaService } from '../prisma/prisma.service';
import { type AiCall, exceedsCostCeiling } from './domain/cost-ceiling';

/**
 * Custo de IA por tentativa. `allow` roda antes de cada chamada, inclusive nos retries
 * (o gasto já gravado conta); `record` soma o `usage` de toda resposta recebida. Estourar o teto
 * pausa a tentativa com alerta ao admin, sem reprovar.
 */
@Injectable()
export class LlmBudgetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pauser: PauseAttemptService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** `false` quando o teto foi atingido: a tentativa já foi pausada e o job deve encerrar sem falhar. */
  async allow(attemptId: string, call: AiCall): Promise<boolean> {
    const attempt = await this.prisma.attempt.findUniqueOrThrow({ where: { id: attemptId }, select: { llmCostUsdMicros: true } });
    if (!exceedsCostCeiling(attempt.llmCostUsdMicros, call, this.config.llmCostCeilingMicros)) return true;
    await this.pauser.pause(
      attemptId,
      'COST_CEILING',
      `Teto de custo de IA atingido (${attempt.llmCostUsdMicros} de ${this.config.llmCostCeilingMicros} micro-dólares) antes de ${call}`,
    );
    return false;
  }

  async record(attemptId: string, usage: { costUsdMicros: number }): Promise<void> {
    await this.prisma.attempt.update({ where: { id: attemptId }, data: { llmCostUsdMicros: { increment: usage.costUsdMicros } } });
  }
}
