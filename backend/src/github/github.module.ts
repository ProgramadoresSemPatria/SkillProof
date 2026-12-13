import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { JobsModule } from '../jobs/jobs.module';
import { GithubCodeSource } from './github-code-source';
import { GithubTokenService } from './github-token.service';
import { GithubOAuthController } from './oauth.controller';
import { GithubOAuthService } from './oauth.service';
import { GithubService } from './github.service';

@Module({
  imports: [AuthModule, JobsModule],
  controllers: [GithubOAuthController],
  providers: [GithubOAuthService, GithubService, GithubCodeSource, GithubTokenService],
  exports: [GithubService, GithubCodeSource, GithubTokenService],
})
export class GithubModule {}
