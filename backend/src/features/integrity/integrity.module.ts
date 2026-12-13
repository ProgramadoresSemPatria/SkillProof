import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { IntegrityService } from './services/integrity.service';
import { SignalsController } from './controllers/signals.controller';

@Module({
  imports: [AuthModule],
  controllers: [SignalsController],
  providers: [IntegrityService],
  exports: [IntegrityService],
})
export class IntegrityModule {}
