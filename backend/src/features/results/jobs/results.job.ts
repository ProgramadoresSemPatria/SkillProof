import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { JobsService } from '../../../infra/jobs/jobs.service';
import { RESULTS_FINALIZE_QUEUE } from '../../../infra/jobs/queues';
import { type FinalizeJobData, ResultsService } from '../services/results.service';

@Injectable()
export class ResultsJob implements OnApplicationBootstrap {
  constructor(
    private readonly jobs: JobsService,
    private readonly results: ResultsService,
  ) {}

  async onApplicationBootstrap() {
    await this.jobs.work<FinalizeJobData>(RESULTS_FINALIZE_QUEUE, 'RESULTS_JOB_FAILED', (data) => this.results.finalize(data), { pollingIntervalSeconds: 1 });
  }
}
