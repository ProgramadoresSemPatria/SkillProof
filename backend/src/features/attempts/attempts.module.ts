import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AttemptsController } from './controllers/attempts.controller';
import { CurrentAttemptController } from './controllers/current.controller';

@Module({
  imports: [AuthModule],
  controllers: [AttemptsController, CurrentAttemptController],
})
export class AttemptsModule {}
