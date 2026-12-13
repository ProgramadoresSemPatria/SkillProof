import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { IntegrityModule } from '../integrity/integrity.module';
import { JobsModule } from '../../infra/jobs/jobs.module';
import { TheoryDeadlineJob } from './jobs/theory-deadline.job';
import { TheoryController } from './controllers/theory.controller';
import { TheoryService } from './services/theory.service';

@Module({
  imports: [AuthModule, JobsModule, IntegrityModule],
  controllers: [TheoryController],
  providers: [TheoryService, TheoryDeadlineJob],
})
export class TheoryModule {}
