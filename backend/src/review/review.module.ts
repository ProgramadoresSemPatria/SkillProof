import { Module } from '@nestjs/common';
import { AiClientModule } from '../ai-client/ai-client.module';
import { AuthModule } from '../auth/auth.module';
import { JobsModule } from '../jobs/jobs.module';
import { AnalysisController } from './analysis.controller';
import { AnalysisJob } from './analysis.job';
import { AnalysisService } from './analysis.service';
import { CHALLENGE_CODE_SOURCE, UnconfiguredChallengeCodeSource } from './challenge-code-source';
import { CodeFilesService } from './code-files.service';

@Module({
  imports: [AuthModule, JobsModule, AiClientModule],
  controllers: [AnalysisController],
  // A T36 (cliente GitHub) troca este provider pela implementação sobre o Octokit.
  providers: [AnalysisService, AnalysisJob, CodeFilesService, { provide: CHALLENGE_CODE_SOURCE, useClass: UnconfiguredChallengeCodeSource }],
  exports: [AnalysisService, CodeFilesService],
})
export class ReviewModule {}
