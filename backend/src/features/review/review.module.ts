import { Module } from '@nestjs/common';
import { AiClientModule } from '../../infra/ai-client/ai-client.module';
import { AuthModule } from '../auth/auth.module';
import { GithubCodeSource } from '../github/github-code-source';
import { GithubModule } from '../github/github.module';
import { JobsModule } from '../../infra/jobs/jobs.module';
import { AnalysisController } from './controllers/analysis.controller';
import { AnalysisJob } from './jobs/analysis.job';
import { AnalysisService } from './services/analysis.service';
import { CHALLENGE_CODE_SOURCE } from './sources/challenge-code-source';
import { CodeFilesService } from './services/code-files.service';

@Module({
  imports: [AuthModule, JobsModule, AiClientModule, GithubModule],
  controllers: [AnalysisController],
  providers: [AnalysisService, AnalysisJob, CodeFilesService, { provide: CHALLENGE_CODE_SOURCE, useExisting: GithubCodeSource }],
  exports: [AnalysisService, CodeFilesService],
})
export class ReviewModule {}
