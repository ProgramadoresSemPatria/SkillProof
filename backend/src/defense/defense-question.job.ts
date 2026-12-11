import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { JobsService } from '../jobs/jobs.service';
import { DEFENSE_QUESTION_QUEUE } from '../jobs/queues';
import { DefenseService, type QuestionJobData } from './defense.service';

/** REV-06: 1 execução + 3 retries; esgotados, a tentativa vai para PAUSED com alerta `AI_UNAVAILABLE`. */
@Injectable()
export class DefenseQuestionJob implements OnApplicationBootstrap {
  constructor(
    private readonly jobs: JobsService,
    private readonly defense: DefenseService,
  ) {}

  async onApplicationBootstrap() {
    await this.jobs.work<QuestionJobData>(DEFENSE_QUESTION_QUEUE, 'AI_UNAVAILABLE', (data) => this.defense.generateQuestion(data), { pollingIntervalSeconds: 1 });
  }
}
