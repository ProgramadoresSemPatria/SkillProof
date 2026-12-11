import { Module } from '@nestjs/common';
import { JobsModule } from '../jobs/jobs.module';
import { IssueJob } from './issue.job';
import { IssueService } from './issue.service';
import { SigningKeyController } from './signing-key.controller';
import { SigningKeyService } from './signing-key.service';

@Module({
  imports: [JobsModule],
  controllers: [SigningKeyController],
  providers: [SigningKeyService, IssueService, IssueJob],
  exports: [SigningKeyService],
})
export class CertificatesModule {}
