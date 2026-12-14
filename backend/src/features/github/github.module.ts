import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GithubCodeSource } from './github-code-source';
import { GithubOAuthController } from './controllers/oauth.controller';
import { GithubCleanupService } from './services/github-cleanup.service';
import { GithubOAuthService } from './services/oauth.service';
import { GithubService } from './services/github.service';

@Module({
  imports: [AuthModule],
  controllers: [GithubOAuthController],
  providers: [GithubOAuthService, GithubService, GithubCodeSource, GithubCleanupService],
  exports: [GithubService, GithubCodeSource],
})
export class GithubModule {}
