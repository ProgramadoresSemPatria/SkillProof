import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { type AttemptStatus, transition } from '../../features/attempts/domain/attempt-state';
import { type Deadline, freezeDeadlines } from '../../features/attempts/domain/deadlines';
import { PrismaService } from '../prisma/prisma.service';

/**
 * REV-06 / ATT-10: falha externa esgotada leva a tentativa a PAUSED, congela os
 * prazos que corriam e cria um AdminAlert. Nada reprova o candidato.
 */
@Injectable()
export class PauseAttemptService {
  constructor(private readonly prisma: PrismaService) {}

  async pause(attemptId: string, kind: string, message: string, now = new Date()): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const attempt = await tx.attempt.findUnique({ where: { id: attemptId } });
      if (!attempt) {
        return;
      }

      if (transition({ status: attempt.status as AttemptStatus }, 'PAUSE').ok) {
        // PAUSE só vale nos estados assíncronos (ATT-08); deles, só a defesa tem prazo correndo.
        const defense = await tx.defenseSession.findFirst({ where: { attemptId, finishedAt: null }, orderBy: { tryNumber: 'desc' } });
        const deadlines: Deadline[] = [];
        if (defense && !defense.startedAt) {
          deadlines.push({ name: 'defense.start', at: defense.startDeadlineAt });
        }
        if (defense?.answerDeadlineAt) {
          deadlines.push({ name: 'defense.answer', at: defense.answerDeadlineAt });
        }

        // Só pausa se o status não mudou desde a leitura (outro job pode ter avançado a tentativa).
        const paused = await tx.attempt.updateMany({
          where: { id: attemptId, status: attempt.status },
          data: {
            status: 'PAUSED',
            pausedFrom: attempt.status,
            frozenDeadlines: freezeDeadlines(deadlines, now) as unknown as Prisma.InputJsonValue,
          },
        });
        if (paused.count === 1 && defense) {
          // Nova versão: os jobs `deadline.*` já agendados deixam de valer (idempotência por versão).
          await tx.defenseSession.update({ where: { id: defense.id }, data: { deadlineVersion: { increment: 1 } } });
        }
      }
      await tx.adminAlert.create({ data: { attemptId, kind, message } });
    });
  }
}
