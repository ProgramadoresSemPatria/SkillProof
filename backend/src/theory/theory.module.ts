import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { IntegrityModule } from '../integrity/integrity.module';
import { JobsModule } from '../jobs/jobs.module';
import { TheoryDeadlineJob } from './theory-deadline.job';
import { TheoryController } from './theory.controller';
import { TheoryService } from './theory.service';

@Module({
  imports: [AuthModule, JobsModule, IntegrityModule],
  controllers: [TheoryController],
  providers: [TheoryService, TheoryDeadlineJob],
})
export class TheoryModule {}
