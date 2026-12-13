import { Module } from '@nestjs/common';
import { JobsModule } from '../../infra/jobs/jobs.module';
import { GithubWebhookController } from './controllers/github-webhook.controller';
import { GithubWebhookService } from './services/github-webhook.service';

@Module({
  imports: [JobsModule],
  controllers: [GithubWebhookController],
  providers: [GithubWebhookService],
})
export class WebhooksModule {}
