import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AttemptsModule } from './attempts/attempts.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from './config/config.module';
import { GithubModule } from './github/github.module';
import { HealthModule } from './health/health.module';
import { JobsModule } from './jobs/jobs.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({ imports: [ConfigModule, PrismaModule, HealthModule, AuthModule, GithubModule, JobsModule, AttemptsModule, ScheduleModule.forRoot()] })
export class AppModule {}
