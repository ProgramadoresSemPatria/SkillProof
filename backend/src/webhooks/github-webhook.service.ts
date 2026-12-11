import { Inject, Injectable } from '@nestjs/common';
import { DomainError } from '../common/domain-error';
import type { AppConfig } from '../config/config';
import { APP_CONFIG } from '../config/config.module';
import { decryptToken } from '../github/token-crypto';
import { PrismaService } from '../prisma/prisma.service';
import { defaultBranchSha, repoOf, verifySignature, type PushPayload } from './domain/push';

const invalidSignature = () => new DomainError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Assinatura do webhook inválida');

/** Webhook do repositório do candidato (CHAL-08). A autenticidade vem do segredo HMAC de cada repositório. */
@Injectable()
export class GithubWebhookService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async receive(event: string | undefined, rawBody: Buffer | undefined, signature: string | undefined, payload: PushPayload | undefined): Promise<void> {
    const repo = repoOf(payload);
    const run = repo && (await this.prisma.challengeRun.findFirst({
      where: { repoOwner: { equals: repo.owner, mode: 'insensitive' }, repoName: { equals: repo.name, mode: 'insensitive' } },
    }));
    // Repositório desconhecido e assinatura errada saem iguais: o endpoint não diz quais repositórios existem.
    if (!run?.webhookSecretEnc || !rawBody || !verifySignature(decryptToken(run.webhookSecretEnc, this.config.github.tokenKey), rawBody, signature)) {
      throw invalidSignature();
    }
    // `workflow_run` é tratado na T40; `ping` e os demais eventos são aceitos e ignorados.
    if (event !== 'push') return;

    const sha = defaultBranchSha(payload!);
    if (!sha) return;
    // O horário é o do servidor, nunca o do payload (CHAL-08). Reentrega do mesmo push mantém o primeiro horário.
    const known = await this.prisma.push.findFirst({ where: { challengeRunId: run.id, sha } });
    if (known) return;
    const receivedAt = new Date();
    const afterDeadline = Boolean(run.closedAt) || Boolean(run.deadlineAt && receivedAt > run.deadlineAt);
    await this.prisma.push.create({ data: { challengeRunId: run.id, sha, receivedAt, afterDeadline } });
  }
}
