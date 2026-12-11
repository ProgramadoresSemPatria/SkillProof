import { Controller, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { AdminGuard, JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { problemResponse } from '../common/openapi-contract';
import { PrismaService } from '../prisma/prisma.service';
import { adminAttemptDetailSchema } from './attempt-detail.controller';
import { loadAttemptDetail } from './attempt-detail.loader';
import { planResume } from './domain/resume-attempt';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class OperationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('users/:id/reset-cooldown')
  @HttpCode(204)
  @ApiResponse({ status: 204, description: 'Carência zerada (ADM-04)' })
  @ApiResponse(problemResponse('/v1/admin/users/{id}/reset-cooldown', 'post', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse('/v1/admin/users/{id}/reset-cooldown', 'post', 403, 'Usuário sem role ADMIN (ADM-05)', ['sem-permissao']))
  @ApiResponse(problemResponse('/v1/admin/users/{id}/reset-cooldown', 'post', 404, 'Usuário inexistente', ['nao-encontrado']))
  async resetCooldown(@Param('id') id: string): Promise<void> {
    // `updateMany` não falha em linha ausente: o `count` distingue usuário inexistente de carência já vazia.
    const { count } = await this.prisma.user.updateMany({ where: { id }, data: { cooldownUntil: null } });
    if (count === 0) throw new DomainError(404, 'NOT_FOUND', 'Usuário não encontrado');
  }

  @Post('attempts/:id/resume')
  @HttpCode(200)
  @ApiResponse({ status: 200, description: 'Tentativa retomada: volta ao estado de onde pausou, com os prazos recriados e os alertas abertos resolvidos (ATT-10)', content: { 'application/json': { schema: adminAttemptDetailSchema } } })
  @ApiResponse(problemResponse('/v1/admin/attempts/{id}/resume', 'post', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse('/v1/admin/attempts/{id}/resume', 'post', 403, 'Usuário sem role ADMIN (ADM-05)', ['sem-permissao']))
  @ApiResponse(problemResponse('/v1/admin/attempts/{id}/resume', 'post', 404, 'Tentativa inexistente', ['nao-encontrado']))
  @ApiResponse(problemResponse('/v1/admin/attempts/{id}/resume', 'post', 409, 'Tentativa que não está pausada', ['transicao-invalida']))
  async resume(@Param('id') id: string) {
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      const attempt = await tx.attempt.findUnique({ where: { id } });
      if (!attempt) throw new DomainError(404, 'NOT_FOUND', 'Tentativa não encontrada');

      const plan = planResume(attempt, now);
      if (!plan.ok) throw new DomainError(409, 'INVALID_TRANSITION', 'Ação inválida para o estado atual', { status: plan.status });

      // O `status: PAUSED` no filtro torna a retomada atômica: de duas requisições simultâneas só uma altera a linha.
      const resumed = await tx.attempt.updateMany({
        where: { id, status: 'PAUSED' },
        data: { status: plan.status, pausedFrom: null, frozenDeadlines: Prisma.DbNull },
      });
      if (resumed.count === 0) throw new DomainError(409, 'INVALID_TRANSITION', 'Ação inválida para o estado atual', { status: 'PAUSED' });

      const defense = await tx.defenseSession.findFirst({ where: { attemptId: id, finishedAt: null }, orderBy: { tryNumber: 'desc' } });
      if (defense) {
        // Nova versão: os jobs `deadline.*` agendados antes da pausa deixam de valer (idempotência por versão).
        await tx.defenseSession.update({
          where: { id: defense.id },
          data: {
            deadlineVersion: { increment: 1 },
            ...(plan.deadlines.defenseStartAt && { startDeadlineAt: plan.deadlines.defenseStartAt }),
            ...(plan.deadlines.defenseAnswerAt && { answerDeadlineAt: plan.deadlines.defenseAnswerAt }),
          },
        });
      }
      await tx.adminAlert.updateMany({ where: { attemptId: id, resolvedAt: null }, data: { resolvedAt: now } });
    });

    return loadAttemptDetail(this.prisma, id, now);
  }
}
