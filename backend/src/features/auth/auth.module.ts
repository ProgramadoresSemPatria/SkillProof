import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { SigningKeyService } from '../certificates/services/signing-key.service';
import { APP_CONFIG } from '../../infra/config/config.module';
import type { AppConfig } from '../../infra/config/config';
import { LOGIN_RATE_LIMIT_MAX_ATTEMPTS, LOGIN_RATE_LIMIT_TTL_MS } from './domain/login-rate-limit';
import { ACCESS_TOKEN_TTL_SECONDS } from './domain/tokens';
import { AdminGuard, JwtAuthGuard } from './guards/guards';
import { HashingService } from './services/hashing.service';
import { LoginThrottlerGuard } from './guards/login-throttler.guard';
import { MeController } from './controllers/me.controller';
import { RefreshTokenCleanupService } from './services/refresh-token-cleanup.service';
import { SessionController } from './controllers/session.controller';
import { SessionService } from './services/session.service';
import { SignupController } from './controllers/signup.controller';
import { SignupService } from './services/signup.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        secret: config.jwtSecret,
        signOptions: { expiresIn: ACCESS_TOKEN_TTL_SECONDS },
      }),
    }),
    // ISSUE-70: só o login usa @Throttle (ver session.controller.ts); as
    // demais rotas não aplicam o ThrottlerGuard e não são afetadas.
    ThrottlerModule.forRoot({ throttlers: [{ ttl: LOGIN_RATE_LIMIT_TTL_MS, limit: LOGIN_RATE_LIMIT_MAX_ATTEMPTS }] }),
  ],
  controllers: [SignupController, SessionController, MeController],
  providers: [HashingService, SessionService, SignupService, JwtAuthGuard, AdminGuard, RefreshTokenCleanupService, LoginThrottlerGuard, SigningKeyService],
  // `SigningKeyService` aqui (e não via CertificatesModule, que importa o AuthModule) evita o ciclo de módulos: é sem estado e só deriva a chave pública.
  exports: [JwtModule, JwtAuthGuard, AdminGuard, SigningKeyService],
})
export class AuthModule {}
