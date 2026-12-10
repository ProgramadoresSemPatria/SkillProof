import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config';
import { ACCESS_TOKEN_TTL_SECONDS } from './domain/tokens';
import { AdminGuard, JwtAuthGuard } from './guards';
import { HashingService } from './hashing.service';
import { MeController } from './me.controller';
import { RefreshTokenCleanupService } from './refresh-token-cleanup.service';
import { SessionController } from './session.controller';
import { SessionService } from './session.service';
import { SignupController } from './signup.controller';
import { SignupService } from './signup.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        secret: config.jwtSecret,
        signOptions: { expiresIn: ACCESS_TOKEN_TTL_SECONDS },
      }),
    }),
  ],
  controllers: [SignupController, SessionController, MeController],
  providers: [HashingService, SessionService, SignupService, JwtAuthGuard, AdminGuard, RefreshTokenCleanupService],
})
export class AuthModule {}
