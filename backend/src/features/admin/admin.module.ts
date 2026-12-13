import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CertificatesModule } from '../certificates/certificates.module';
import { DefenseModule } from '../defense/defense.module';
import { ReviewModule } from '../review/review.module';
import { AttemptDetailController } from './controllers/attempt-detail.controller';
import { AttemptsListController } from './controllers/attempts-list.controller';
import { OperationsController } from './controllers/operations.controller';
import { RevokeController } from './controllers/revoke.controller';

@Module({
  imports: [AuthModule, CertificatesModule, ReviewModule, DefenseModule],
  controllers: [AttemptsListController, AttemptDetailController, RevokeController, OperationsController],
})
export class AdminModule {}
