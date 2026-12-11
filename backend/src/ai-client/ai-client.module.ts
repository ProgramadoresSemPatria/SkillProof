import { Module } from '@nestjs/common';
import type { AppConfig } from '../config/config';
import { APP_CONFIG } from '../config/config.module';
import { JobsModule } from '../jobs/jobs.module';
import { type AiClient, createAiClient } from './client';
import { LlmBudgetService } from './llm-budget.service';

export const AI_CLIENT = Symbol('AI_CLIENT');

@Module({
  imports: [JobsModule],
  providers: [{ provide: AI_CLIENT, inject: [APP_CONFIG], useFactory: (config: AppConfig): AiClient => createAiClient({ baseUrl: config.aiServiceUrl }) }, LlmBudgetService],
  exports: [AI_CLIENT, LlmBudgetService],
})
export class AiClientModule {}
