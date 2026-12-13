import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CertificatesModule } from '../certificates/certificates.module';
import { JobsModule } from '../../infra/jobs/jobs.module';
import { ResultsController } from './controllers/results.controller';
import { ResultsJob } from './jobs/results.job';
import { ResultsService } from './services/results.service';

@Module({
  imports: [AuthModule, JobsModule, CertificatesModule],
  controllers: [ResultsController],
  providers: [ResultsService, ResultsJob],
})
export class ResultsModule {}
