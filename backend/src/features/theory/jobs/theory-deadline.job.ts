import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { JobsService } from '../../../infra/jobs/jobs.service';
import { THEORY_DEADLINE_QUEUE, TheoryService, type TheoryDeadlineJobData } from '../services/theory.service';

/** THEO-05: vence a questão no prazo mesmo sem nenhuma leitura do candidato. */
@Injectable()
export class TheoryDeadlineJob implements OnApplicationBootstrap {
  constructor(
    private readonly jobs: JobsService,
    private readonly theory: TheoryService,
  ) {}

  async onApplicationBootstrap() {
    await this.jobs.work<TheoryDeadlineJobData>(THEORY_DEADLINE_QUEUE, 'DEADLINE_JOB_FAILED', (data) => this.theory.expireFromJob(data), {
      pollingIntervalSeconds: 1,
    });
  }
}
