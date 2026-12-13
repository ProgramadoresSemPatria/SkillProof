import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { JobsService } from '../../../infra/jobs/jobs.service';
import { ANALYSIS_QUEUE } from '../../../infra/jobs/queues';
import { type AnalysisJobData, AnalysisService } from '../services/analysis.service';

/** REV-06: 1 execução + 3 retries; esgotados, a tentativa vai para PAUSED com alerta `AI_UNAVAILABLE`. */
@Injectable()
export class AnalysisJob implements OnApplicationBootstrap {
  constructor(
    private readonly jobs: JobsService,
    private readonly analysis: AnalysisService,
  ) {}

  async onApplicationBootstrap() {
    await this.jobs.work<AnalysisJobData>(ANALYSIS_QUEUE, 'AI_UNAVAILABLE', (data) => this.analysis.run(data), { pollingIntervalSeconds: 1 });
  }
}
