import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AttemptJob } from '../../../infra/jobs/jobs.service';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { buildPayload, expiryOf } from '../domain/payload';
import { canonicalize, generateCertificateCode, hashPayload, signPayload } from '../domain/signing';
import { SigningKeyService } from './signing-key.service';

export type IssueJobData = AttemptJob;

const MAX_CODE_ATTEMPTS = 5;

const isUniqueViolation = (error: unknown, field: string) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && String(error.meta?.target).includes(field);

/** Emissão do certificado (CERT-01, CERT-02, CERT-05). */
@Injectable()
export class IssueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly keys: SigningKeyService,
  ) {}

  /**
   * Job `certificates.issue`: idempotente por tentativa (`attemptId` é único no certificado), então um reenvio
   * do job não emite outro. Emite, trava a role do usuário e registra `CERT_ISSUED` na mesma transação.
   */
  async issue({ attemptId }: IssueJobData): Promise<void> {
    const attempt = await this.prisma.attempt.findUnique({ where: { id: attemptId }, include: { user: true, certificate: { select: { id: true } } } });
    if (attempt?.status !== 'APPROVED' || attempt.certificate) return;
    const { theoryScore, challengeScore, defenseScore, finalScore } = attempt;
    if (theoryScore === null || challengeScore === null || defenseScore === null || finalScore === null) throw new Error(`Tentativa ${attemptId} aprovada sem as notas`);

    const run = await this.prisma.challengeRun.findFirst({ where: { attemptId, review: { isNot: null } }, orderBy: { tryNumber: 'desc' } });
    if (!run?.repoUrl || !run.finalSha) throw new Error(`Tentativa ${attemptId} aprovada sem repositório e SHA final`);

    for (let tries = 0; tries < MAX_CODE_ATTEMPTS; tries++) {
      const code = generateCertificateCode();
      const issuedAt = new Date();
      const payload = buildPayload({
        code,
        name: attempt.user.name,
        track: attempt.track,
        scores: { theory: theoryScore, challenge: challengeScore, defense: defenseScore, final: finalScore },
        issuedAt,
        repoUrl: run.repoUrl,
        finalSha: run.finalSha,
      });
      const canonical = canonicalize(payload);
      try {
        await this.prisma.$transaction([
          this.prisma.certificate.create({
            data: {
              code,
              attemptId,
              payload,
              payloadHash: hashPayload(canonical),
              signature: signPayload(canonical, this.keys.privateKey),
              keyId: this.keys.keyId,
              issuedAt,
              expiresAt: expiryOf(issuedAt),
            },
          }),
          // CERT-05: a role certificada fica travada para novas tentativas.
          this.prisma.user.update({ where: { id: attempt.userId }, data: { certifiedTrack: attempt.track } }),
          this.prisma.timelineEvent.create({ data: { attemptId, kind: 'CERT_ISSUED', at: issuedAt, data: { track: attempt.track } } }),
        ]);
        return;
      } catch (error) {
        if (isUniqueViolation(error, 'attemptId')) return; // outra execução do job emitiu primeiro
        if (!isUniqueViolation(error, 'code')) throw error;
      }
    }
    throw new Error(`Sem código de certificado único em ${MAX_CODE_ATTEMPTS} tentativas`);
  }
}
