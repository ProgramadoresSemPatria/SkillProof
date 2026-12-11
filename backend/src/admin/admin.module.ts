import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DefenseModule } from '../defense/defense.module';
import { ReviewModule } from '../review/review.module';
import { AttemptDetailController } from './attempt-detail.controller';
import { AttemptsListController } from './attempts-list.controller';
import { OperationsController } from './operations.controller';
import { RevokeController } from './revoke.controller';

@Module({
  imports: [AuthModule, ReviewModule, DefenseModule],
  controllers: [AttemptsListController, AttemptDetailController, RevokeController, OperationsController],
})
export class AdminModule {}
