import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AttemptDetailController } from './attempt-detail.controller';
import { AttemptsListController } from './attempts-list.controller';
import { RevokeController } from './revoke.controller';

@Module({
  imports: [AuthModule],
  controllers: [AttemptsListController, AttemptDetailController, RevokeController],
})
export class AdminModule {}
