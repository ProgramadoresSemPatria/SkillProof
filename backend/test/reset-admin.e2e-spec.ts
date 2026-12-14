import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resetAdminAttempts } from '../prisma/reset-admin';

const ADMIN = 'reset-admin@example.com';
const COMMON = 'reset-comum@example.com';

describe('reset de teste do admin', () => {
  const prisma = new PrismaClient();
  const clean = async () => {
    await prisma.attempt.deleteMany({ where: { user: { email: { in: [ADMIN, COMMON] } } } });
    await prisma.user.deleteMany({ where: { email: { in: [ADMIN, COMMON] } } });
  };
  beforeAll(clean);
  afterAll(async () => {
    await clean();
    await prisma.$disconnect();
  });

  it('libera o admin para uma tentativa nova e não mexe em usuário comum', async () => {
    const future = new Date(Date.now() + 86_400_000);
    const admin = await prisma.user.create({
      data: { name: 'A', email: ADMIN, passwordHash: 'x', role: 'ADMIN', cooldownUntil: future, certifiedTrack: 'FULL_STACK' },
    });
    const common = await prisma.user.create({ data: { name: 'C', email: COMMON, passwordHash: 'x', cooldownUntil: future } });
    await prisma.attempt.create({ data: { userId: admin.id, track: 'FULL_STACK', status: 'CHALLENGE' } });
    await prisma.attempt.create({ data: { userId: common.id, track: 'FULL_STACK', status: 'CHALLENGE' } });

    await resetAdminAttempts(prisma, ADMIN);

    const after = await prisma.user.findUniqueOrThrow({ where: { id: admin.id } });
    expect(after.cooldownUntil).toBeNull();
    expect(after.certifiedTrack).toBeNull();
    expect((await prisma.attempt.findFirstOrThrow({ where: { userId: admin.id } })).status).toBe('FAILED');
    // Uma tentativa nova passa pelo índice "uma ativa por usuário".
    await prisma.attempt.create({ data: { userId: admin.id, track: 'FULL_STACK', status: 'THEORY' } });

    expect((await prisma.user.findUniqueOrThrow({ where: { id: common.id } })).cooldownUntil).not.toBeNull();
    expect((await prisma.attempt.findFirstOrThrow({ where: { userId: common.id } })).status).toBe('CHALLENGE');
  });
});
