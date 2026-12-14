import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { JobsService } from '../../../infra/jobs/jobs.service';
import { DEFENSE_EVALUATE_QUEUE, DEFENSE_QUESTION_QUEUE } from '../../../infra/jobs/queues';
import { DefenseService, type EvaluateJobData, type QuestionJobData } from '../services/defense.service';

/** REV-06: 1 execução + 3 retries; esgotados, a tentativa vai para PAUSED com alerta `AI_UNAVAILABLE`. */
@Injectable()
export class DefenseQuestionJob implements OnApplicationBootstrap {
  constructor(
    private readonly jobs: JobsService,
    private readonly defense: DefenseService,
  ) {}

  async onApplicationBootstrap() {
    await this.jobs.work<QuestionJobData>(DEFENSE_QUESTION_QUEUE, 'AI_UNAVAILABLE', (data) => this.defense.generateQuestion(data), { pollingIntervalSeconds: 1 });
    await this.jobs.work<EvaluateJobData>(DEFENSE_EVALUATE_QUEUE, 'AI_UNAVAILABLE', (data) => this.defense.evaluate(data), { pollingIntervalSeconds: 1 });
  }
}
