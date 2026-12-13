import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { JobsService } from '../../../infra/jobs/jobs.service';
import { DEADLINE_DEFENSE_ANSWER_QUEUE, DEADLINE_DEFENSE_START_QUEUE } from '../../../infra/jobs/queues';
import type { DefenseDeadlineJobData } from '../defense-deadlines';
import { DefenseService } from '../services/defense.service';

/** DEF-02 e DEF-06: vencem a janela de início e a resposta mesmo sem nenhuma leitura do candidato. */
@Injectable()
export class DefenseDeadlineJob implements OnApplicationBootstrap {
  constructor(
    private readonly jobs: JobsService,
    private readonly defense: DefenseService,
  ) {}

  async onApplicationBootstrap() {
    const polling = { pollingIntervalSeconds: 1 };
    await this.jobs.work<DefenseDeadlineJobData>(DEADLINE_DEFENSE_START_QUEUE, 'DEADLINE_JOB_FAILED', (data) => this.defense.expireFromJob(data), polling);
    await this.jobs.work<DefenseDeadlineJobData>(DEADLINE_DEFENSE_ANSWER_QUEUE, 'DEADLINE_JOB_FAILED', (data) => this.defense.expireFromJob(data), polling);
  }
}
