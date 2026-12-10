import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TheoryController } from './theory.controller';
import { TheoryService } from './theory.service';

@Module({
  imports: [AuthModule],
  controllers: [TheoryController],
  providers: [TheoryService],
})
export class TheoryModule {}
