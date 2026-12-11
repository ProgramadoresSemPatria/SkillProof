import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { JobsModule } from '../jobs/jobs.module';
import { ResultsController } from './results.controller';
import { ResultsJob } from './results.job';
import { ResultsService } from './results.service';

@Module({
  imports: [AuthModule, JobsModule],
  controllers: [ResultsController],
  providers: [ResultsService, ResultsJob],
})
export class ResultsModule {}
