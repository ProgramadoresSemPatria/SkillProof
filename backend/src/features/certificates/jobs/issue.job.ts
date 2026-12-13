import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { JobsService } from '../../../infra/jobs/jobs.service';
import { CERTIFICATES_ISSUE_QUEUE } from '../../../infra/jobs/queues';
import { type IssueJobData, IssueService } from '../services/issue.service';

@Injectable()
export class IssueJob implements OnApplicationBootstrap {
  constructor(
    private readonly jobs: JobsService,
    private readonly issuer: IssueService,
  ) {}

  async onApplicationBootstrap() {
    await this.jobs.work<IssueJobData>(CERTIFICATES_ISSUE_QUEUE, 'CERT_ISSUE_FAILED', (data) => this.issuer.issue(data), { pollingIntervalSeconds: 1 });
  }
}
