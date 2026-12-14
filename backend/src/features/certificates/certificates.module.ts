import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CertificatesController } from './controllers/certificates.controller';
import { JobsModule } from '../../infra/jobs/jobs.module';
import { IssueJob } from './jobs/issue.job';
import { IssueService } from './services/issue.service';
import { MyCertificateService } from './services/my-certificate.service';
import { OpenBadgesController } from './controllers/openbadges.controller';
import { OpenBadgesService } from './services/openbadges.service';
import { PdfService } from './services/pdf.service';
import { SigningKeyController } from './controllers/signing-key.controller';
import { SigningKeyService } from './services/signing-key.service';

@Module({
  imports: [AuthModule, JobsModule],
  controllers: [SigningKeyController, CertificatesController, OpenBadgesController],
  providers: [SigningKeyService, IssueService, IssueJob, MyCertificateService, PdfService, OpenBadgesService],
  exports: [SigningKeyService],
})
export class CertificatesModule {}
