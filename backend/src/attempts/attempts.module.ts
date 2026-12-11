import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AttemptsController } from './attempts.controller';
import { CurrentAttemptController } from './current.controller';

@Module({
  imports: [AuthModule],
  controllers: [AttemptsController, CurrentAttemptController],
})
export class AttemptsModule {}
