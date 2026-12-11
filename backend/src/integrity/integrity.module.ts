import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { IntegrityService } from './integrity.service';
import { SignalsController } from './signals.controller';

@Module({
  imports: [AuthModule],
  controllers: [SignalsController],
  providers: [IntegrityService],
  exports: [IntegrityService],
})
export class IntegrityModule {}
