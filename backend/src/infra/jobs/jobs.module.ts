import { Module } from '@nestjs/common';
import { JobsService } from './jobs.service';
import { PauseAttemptService } from './pause-attempt.service';

@Module({
  providers: [JobsService, PauseAttemptService],
  exports: [JobsService, PauseAttemptService],
})
export class JobsModule {}
