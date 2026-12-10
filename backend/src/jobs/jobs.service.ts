import { Inject, Injectable, Logger, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { PgBoss, type SendOptions } from 'pg-boss';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config';
import { PauseAttemptService } from './pause-attempt.service';

export interface RetryPolicy {
  retryLimit: number;
  retryDelay: number;
  retryBackoff: boolean;
}

// REV-06: "falha 3 vezes seguidas" = 1 execução + 2 retries, com backoff exponencial a partir de 2 s.
export const DEFAULT_RETRY_POLICY: RetryPolicy = { retryLimit: 2, retryDelay: 2, retryBackoff: true };

/** Job de uma tentativa: falhas externas esgotadas pausam a tentativa em vez de reprová-la. */
export interface AttemptJob {
  attemptId: string;
}

export interface WorkOptions {
  retry?: RetryPolicy;
  pollingIntervalSeconds?: number;
}

@Injectable()
export class JobsService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(JobsService.name);
  private readonly boss: PgBoss;

  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    private readonly pauser: PauseAttemptService,
  ) {
    this.boss = new PgBoss({ connectionString: config.jobsDatabaseUrl });
    this.boss.on('error', (error) => this.logger.error(error));
  }

  // Antes do onApplicationBootstrap dos módulos que registram filas.
  async onModuleInit() {
    await this.boss.start();
  }

  async onApplicationShutdown() {
    await this.boss.stop({ graceful: false });
  }

  /**
   * Registra a fila e o worker. Na última falha, pausa a tentativa com um AdminAlert
   * do tipo `alertKind` (ex.: AI_UNAVAILABLE) e deixa o job como falho.
   */
  async work<T extends AttemptJob>(queue: string, alertKind: string, handler: (data: T) => Promise<void>, options: WorkOptions = {}) {
    const retry = options.retry ?? DEFAULT_RETRY_POLICY;
    await this.boss.createQueue(queue, retry);
    const polling = options.pollingIntervalSeconds ? { pollingIntervalSeconds: options.pollingIntervalSeconds } : {};
    await this.boss.work<T>(queue, polling, async ([job]) => {
      if (!job) {
        return;
      }
      try {
        await handler(job.data);
      } catch (error) {
        if (job.retryCount >= retry.retryLimit) {
          await this.pauser.pause(job.data.attemptId, alertKind, `${queue}: ${error instanceof Error ? error.message : String(error)}`);
        }
        throw error;
      }
    });
  }

  send<T extends AttemptJob>(queue: string, data: T, options: SendOptions = {}) {
    return this.boss.send(queue, data, options);
  }
}
