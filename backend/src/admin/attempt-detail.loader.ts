import type { PrismaService } from '../prisma/prisma.service';
import { type AttemptDetailSource, buildAttemptDetail } from './domain/attempt-detail';

/** Carrega a tentativa com tudo que o `AdminAttemptDetail` mostra; `null` se não existir. */
export async function loadAttemptDetail(prisma: PrismaService, id: string, now = new Date()) {
  const attempt = await prisma.attempt.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, cooldownUntil: true } },
      certificate: { select: { code: true, issuedAt: true, expiresAt: true, revokedAt: true, revokeReason: true } },
      challengeRuns: { select: { tryNumber: true, repoUrl: true } },
      signals: { select: { id: true, kind: true, stage: true, occurredAt: true, detail: true } },
      alerts: { select: { id: true, kind: true, message: true, createdAt: true, resolvedAt: true } },
      timeline: { select: { kind: true, at: true, data: true } },
    },
  });
  if (!attempt) return null;

  // `detail` e `data` são colunas Json: os valores que o app grava são objetos ou nulos.
  return buildAttemptDetail(attempt as unknown as AttemptDetailSource, now);
}
