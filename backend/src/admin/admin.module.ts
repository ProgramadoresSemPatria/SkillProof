import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AttemptsListController } from './attempts-list.controller';

@Module({
  imports: [AuthModule],
  controllers: [AttemptsListController],
})
export class AdminModule {}
