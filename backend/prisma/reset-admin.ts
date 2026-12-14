// Reset de teste dos admins: `pnpm reset:admin` (todos os admins) ou `ADMIN_EMAIL=x@y.com pnpm reset:admin`.
// Para poder refazer o fluxo várias vezes, encerra a tentativa ativa, revoga os certificados e limpa a
// carência e a trava de role. Nada é apagado: o histórico fica, só deixa de bloquear uma tentativa nova (ATT-02..05).
import { PrismaClient } from '@prisma/client';

export async function resetAdminAttempts(prisma: PrismaClient, email?: string): Promise<{ admins: number; attemptsClosed: number }> {
  const now = new Date();
  const user = { role: 'ADMIN' as const, ...(email && { email }) };
  return prisma.$transaction(async (tx) => {
    const closed = await tx.attempt.updateMany({
      where: { user, status: { notIn: ['APPROVED', 'FAILED'] } },
      data: { status: 'FAILED', pausedFrom: null, endedAt: now },
    });
    await tx.certificate.updateMany({
      where: { attempt: { user }, revokedAt: null },
      data: { revokedAt: now, revokeReason: 'reset de teste do admin' },
    });
    const admins = await tx.user.updateMany({ where: user, data: { cooldownUntil: null, certifiedTrack: null } });
    return { admins: admins.count, attemptsClosed: closed.count };
  });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  resetAdminAttempts(prisma, process.env.ADMIN_EMAIL)
    .then((r) => console.log(`reset: ${r.admins} admin(s), ${r.attemptsClosed} tentativa(s) encerrada(s)`))
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
