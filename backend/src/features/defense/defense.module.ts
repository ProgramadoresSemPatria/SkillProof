import { Module } from '@nestjs/common';
import { AiClientModule } from '../../infra/ai-client/ai-client.module';
import { AuthModule } from '../auth/auth.module';
import { JobsModule } from '../../infra/jobs/jobs.module';
import { ReviewModule } from '../review/review.module';
import { DefenseDeadlineJob } from './jobs/defense-deadline.job';
import { DefenseQuestionJob } from './jobs/defense-question.job';
import { DefenseController } from './controllers/defense.controller';
import { DefenseService } from './services/defense.service';

@Module({
  imports: [AuthModule, JobsModule, AiClientModule, ReviewModule],
  controllers: [DefenseController],
  providers: [DefenseService, DefenseQuestionJob, DefenseDeadlineJob],
  exports: [DefenseService],
})
export class DefenseModule {}
