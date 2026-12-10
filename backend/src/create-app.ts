import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { AppConfig } from './config/config';
import { APP_CONFIG } from './config/config.module';
import { ProblemDetailsFilter } from './common/problem-details.filter';

export async function createApp() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('v1');
  app.use(cookieParser());
  app.useGlobalFilters(new ProblemDetailsFilter());

  const config = app.get<AppConfig>(APP_CONFIG);
  // CORS só importa quando o navegador chama o backend diretamente; a chamada
  // servidor-a-servidor do Next.js (rewrites via API_URL) não passa por CORS.
  app.enableCors({ origin: config.frontendOrigin, credentials: true });

  return app;
}
