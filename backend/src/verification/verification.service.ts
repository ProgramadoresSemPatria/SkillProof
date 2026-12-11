import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { type Json, canonicalize, CODE_PATTERN, hashPayload, verifyPayload } from '../certificates/domain/signing';
import { type CertificatePayload, readPayload } from '../certificates/domain/payload';
import { certificateStatus } from '../certificates/domain/status';
import { SigningKeyService } from '../certificates/signing-key.service';
import { DomainError } from '../common/domain-error';
import type { StoredEvaluation, StoredTurn } from '../defense/domain/defense';
import { PrismaService } from '../prisma/prisma.service';
import type { Locale, StoredReviewCriteria } from '../review/domain/review';
import { type ChallengeContent, loadChallengeContent } from '../review/challenge-content';
import { buildEvidence } from './domain/evidence';

const PUBLIC_KEY_URL = '/.well-known/skillproof-signing-key';

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly keys: SigningKeyService,
  ) {}

  /**
   * Confere de novo, a cada acesso, o hash e a assinatura do payload guardado (VER-02) e devolve o payload
   * assinado, ou null se algo não bate. O payload precisa ser do próprio certificado (mesmo código): copiar
   * payload, hash e assinatura de outro certificado não vale.
   */
  private signedPayload(cert: { code: string; payload: Prisma.JsonValue; payloadHash: string; signature: string; keyId: string }): CertificatePayload | null {
    if (cert.keyId !== this.keys.keyId) return null;
    try {
      const canonical = canonicalize(cert.payload as Json);
      if (hashPayload(canonical) !== cert.payloadHash || !verifyPayload(canonical, cert.signature, this.keys.publicKey)) return null;
      const payload = readPayload(cert.payload);
      return payload.code === cert.code ? payload : null;
    } catch {
      return null;
    }
  }

  private content(track: Parameters<typeof loadChallengeContent>[0]): ChallengeContent | null {
    try {
      return loadChallengeContent(track);
    } catch (error) {
      this.logger.warn(`Sem conteúdo do desafio para ${track}: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  }

  async verify(code: string, locale: Locale, now = new Date()) {
    const cert = CODE_PATTERN.test(code)
      ? await this.prisma.certificate.findUnique({ where: { code }, include: { attempt: { include: { user: { select: { name: true } } } } } })
      : null;
    if (!cert) throw new DomainError(404, 'CERTIFICATE_NOT_FOUND', 'Certificado não encontrado');

    const signed = this.signedPayload(cert);
    const valid = signed !== null;
    // Com a assinatura válida, o cabeçalho e a validade vêm do payload assinado, não das colunas (que o banco pode alterar).
    const expiresAt = signed ? new Date(signed.expiresAt) : cert.expiresAt;
    const status = certificateStatus({ expiresAt, revokedAt: cert.revokedAt }, valid, now);
    const { attempt } = cert;
    return {
      code: cert.code,
      status,
      name: signed?.name ?? attempt.user.name,
      track: signed?.track ?? attempt.track,
      issuedAt: signed?.issuedAt ?? cert.issuedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      revokedAt: cert.revokedAt?.toISOString() ?? null,
      finalScore: signed?.scores.final ?? attempt.finalScore ?? 0,
      signature: { valid, algorithm: 'Ed25519' as const, keyId: cert.keyId, payloadHash: cert.payloadHash, publicKeyUrl: PUBLIC_KEY_URL },
      // Revogado e assinatura inválida mostram só o cabeçalho (exceção a VER-05..09).
      evidence: status === 'VALID' || status === 'EXPIRED' ? await this.evidence(attempt.id, attempt.track, locale) : null,
    };
  }

  private async evidence(attemptId: string, track: Parameters<typeof loadChallengeContent>[0], locale: Locale) {
    const [attempt, theory, run, defense, timeline] = await Promise.all([
      this.prisma.attempt.findUniqueOrThrow({ where: { id: attemptId }, select: { theoryScore: true, challengeScore: true, defenseScore: true } }),
      this.prisma.theorySession.findFirst({ where: { attemptId, finishedAt: { not: null } }, orderBy: { tryNumber: 'desc' }, select: { answers: true, questions: true } }),
      this.prisma.challengeRun.findFirst({
        where: { attemptId, review: { isNot: null } },
        orderBy: { tryNumber: 'desc' },
        select: { repoUrl: true, finalSha: true, review: true, submissions: { select: { step: true, status: true, testResults: true, createdAt: true } } },
      }),
      this.prisma.defenseSession.findFirst({ where: { attemptId, evaluation: { not: Prisma.DbNull } }, orderBy: { tryNumber: 'desc' }, select: { evaluation: true, turns: true } }),
      this.prisma.timelineEvent.findMany({ where: { attemptId }, select: { kind: true, at: true, data: true } }),
    ]);
    if (attempt.theoryScore === null || attempt.challengeScore === null || attempt.defenseScore === null || !theory || !run?.review || !run.repoUrl || !run.finalSha || !defense) {
      // Dado incompleto não derruba a página pública: o status segue a assinatura e as evidências saem null. O admin vê o log.
      const missing = [
        attempt.theoryScore === null && 'theoryScore',
        attempt.challengeScore === null && 'challengeScore',
        attempt.defenseScore === null && 'defenseScore',
        !theory && 'theorySession',
        !run?.review && 'codeReview',
        run?.review && (!run.repoUrl || !run.finalSha) && 'repo',
        !defense && 'defenseSession',
      ].filter(Boolean);
      this.logger.error({ event: 'verification_evidence_incomplete', attemptId, missing });
      return null;
    }
    const content = this.content(track);
    return buildEvidence(
      {
        scores: { theory: attempt.theoryScore, challenge: attempt.challengeScore, defense: attempt.defenseScore },
        theory: { answers: theory.answers as Array<{ correct: boolean }>, totalQuestions: (theory.questions as unknown[]).length },
        run: { repoUrl: run.repoUrl, finalSha: run.finalSha, review: { score: run.review.score, criteria: run.review.criteria as unknown as StoredReviewCriteria } },
        steps: (content?.steps.map(({ number, title }) => ({ number, title })) ?? [1, 2, 3].map((number) => ({ number, title: null }))),
        submissions: run.submissions,
        defense: { evaluation: defense.evaluation as unknown as StoredEvaluation, turns: defense.turns as unknown as StoredTurn[] },
        timeline,
      },
      locale,
    );
  }
}
