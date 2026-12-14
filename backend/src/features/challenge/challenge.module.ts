import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GithubModule } from '../github/github.module';
import { IntegrityModule } from '../integrity/integrity.module';
import { ReviewModule } from '../review/review.module';
import { JobsModule } from '../../infra/jobs/jobs.module';
import { CloseJob } from './jobs/close.job';
import { ChallengeController } from './controllers/challenge.controller';
import { ChallengeService } from './services/challenge.service';
import { EvaluateStepJob } from './jobs/evaluate-step.job';
import { PipelineTimeoutJob } from './jobs/pipeline-timeout.job';
import { ProvisionJob } from './jobs/provision.job';
import { RecordPipelineJob } from './jobs/record-pipeline.job';

@Module({
  imports: [AuthModule, JobsModule, GithubModule, IntegrityModule, ReviewModule],
  controllers: [ChallengeController],
  providers: [ChallengeService, ProvisionJob, EvaluateStepJob, PipelineTimeoutJob, RecordPipelineJob, CloseJob],
  exports: [ChallengeService],
})
export class ChallengeModule {}
