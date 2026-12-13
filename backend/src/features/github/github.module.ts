import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GithubCodeSource } from './github-code-source';
import { GithubOAuthController } from './controllers/oauth.controller';
import { GithubOAuthService } from './services/oauth.service';
import { GithubService } from './services/github.service';

@Module({
  imports: [AuthModule],
  controllers: [GithubOAuthController],
  providers: [GithubOAuthService, GithubService, GithubCodeSource],
  exports: [GithubService, GithubCodeSource],
})
export class GithubModule {}
