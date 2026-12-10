import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AttemptsController } from './attempts.controller';

@Module({
  imports: [AuthModule],
  controllers: [AttemptsController],
})
export class AttemptsModule {}
