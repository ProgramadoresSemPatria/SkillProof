import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { RequestMethod } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import type { AppConfig } from './infra/config/config';
import { APP_CONFIG } from './infra/config/config.module';
import { ProblemDetailsFilter } from './common/filters/problem-details.filter';
import { officialContract } from './common/openapi-contract';
import { swaggerSubmitMethods } from './infra/config/domain/swagger-read-only';

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true }); // o HMAC do webhook é sobre o corpo cru
  // A chave pública (CERT-03) e o webhook do GitHub ficam em URLs fixas, fora do /v1.
  app.setGlobalPrefix('v1', {
    exclude: [
      { path: '.well-known/skillproof-signing-key', method: RequestMethod.GET },
      { path: 'webhooks/github', method: RequestMethod.POST },
    ],
  });
  app.use(cookieParser());
  // Cabeçalhos baratos que valem para toda resposta da API (sem CSP: o Swagger usa script inline).
  app.use((_req: unknown, res: { setHeader(name: string, value: string): void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });
  app.useGlobalFilters(new ProblemDetailsFilter());

  const config = app.get<AppConfig>(APP_CONFIG);
  // Sem isto, atrás de um proxy todo mundo tem o IP do proxy e o limite de login/cadastro (por IP) vale para todos juntos.
  if (config.trustProxy > 0) app.set('trust proxy', config.trustProxy);
  // CORS só importa quando o navegador chama o backend diretamente; a chamada
  // servidor-a-servidor do Next.js (rewrites via API_URL) não passa por CORS.
  app.enableCors({ origin: config.frontendOrigin, credentials: true });

  // Swagger só pra testar as rotas já implementadas localmente; em produção
  // fica só leitura (sem "try it out") — o schema vem dos mesmos decorators
  // que o teste de contrato (T11) valida contra api.openapi.yaml.
  const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('SkillProof API').setVersion('0.1.0').build());
  document.openapi = '3.1.0';
  document.components = {
    ...document.components,
    schemas: { ...officialContract.components.schemas, ...document.components?.schemas },
  };
  SwaggerModule.setup('v1/docs', app, document, { swaggerOptions: { supportedSubmitMethods: swaggerSubmitMethods(process.env.NODE_ENV) } });

  return app;
}
