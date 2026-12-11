import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GithubOAuthController } from './oauth.controller';
import { GithubOAuthService } from './oauth.service';

@Module({
  imports: [AuthModule],
  controllers: [GithubOAuthController],
  providers: [GithubOAuthService],
})
export class GithubModule {}
