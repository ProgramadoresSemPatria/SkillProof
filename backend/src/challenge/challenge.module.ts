import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GithubModule } from '../github/github.module';
import { JobsModule } from '../jobs/jobs.module';
import { ChallengeController } from './challenge.controller';
import { ChallengeService } from './challenge.service';
import { ProvisionJob } from './provision.job';

@Module({
  imports: [AuthModule, JobsModule, GithubModule],
  controllers: [ChallengeController],
  providers: [ChallengeService, ProvisionJob],
  exports: [ChallengeService],
})
export class ChallengeModule {}
