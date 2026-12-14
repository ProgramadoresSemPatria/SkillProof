import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AdminModule } from './features/admin/admin.module';
import { AttemptsModule } from './features/attempts/attempts.module';
import { AuthModule } from './features/auth/auth.module';
import { CertificatesModule } from './features/certificates/certificates.module';
import { ChallengeModule } from './features/challenge/challenge.module';
import { ConfigController } from './infra/config/config.controller';
import { ConfigModule } from './infra/config/config.module';
import { DefenseModule } from './features/defense/defense.module';
import { GithubModule } from './features/github/github.module';
import { HealthModule } from './infra/health/health.module';
import { IntegrityModule } from './features/integrity/integrity.module';
import { JobsModule } from './infra/jobs/jobs.module';
import { PrismaModule } from './infra/prisma/prisma.module';
import { ResultsModule } from './features/results/results.module';
import { ReviewModule } from './features/review/review.module';
import { TheoryModule } from './features/theory/theory.module';
import { VerificationModule } from './features/verification/verification.module';
import { WebhooksModule } from './features/webhooks/webhooks.module';

@Module({
  imports: [ConfigModule, PrismaModule, HealthModule, AuthModule, GithubModule, JobsModule, AttemptsModule, IntegrityModule, TheoryModule, ChallengeModule, ReviewModule, DefenseModule, ResultsModule, CertificatesModule, VerificationModule, WebhooksModule, AdminModule, ScheduleModule.forRoot()],
  // Fora do ConfigModule: o controller injeta APP_CONFIG, que vem de config.module (evita import circular).
  controllers: [ConfigController],
})
export class AppModule {}
