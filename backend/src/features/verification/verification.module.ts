import { Module } from '@nestjs/common';
import { CertificatesModule } from '../certificates/certificates.module';
import { VerificationController } from './controllers/verification.controller';
import { VerificationService } from './services/verification.service';

@Module({
  imports: [CertificatesModule],
  controllers: [VerificationController],
  providers: [VerificationService],
})
export class VerificationModule {}
