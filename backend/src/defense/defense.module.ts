import { Module } from '@nestjs/common';
import { AiClientModule } from '../ai-client/ai-client.module';
import { AuthModule } from '../auth/auth.module';
import { JobsModule } from '../jobs/jobs.module';
import { ReviewModule } from '../review/review.module';
import { DefenseQuestionJob } from './defense-question.job';
import { DefenseController } from './defense.controller';
import { DefenseService } from './defense.service';

@Module({
  imports: [AuthModule, JobsModule, AiClientModule, ReviewModule],
  controllers: [DefenseController],
  providers: [DefenseService, DefenseQuestionJob],
  exports: [DefenseService],
})
export class DefenseModule {}
