import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { AdminGuard, JwtAuthGuard } from '../../auth/guards/guards';
import { DomainError } from '../../../common/errors/domain-error';
import { ApiContract } from '../../../common/openapi-contract';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { parseAttemptsFilter } from '../domain/attempts-filter';

@Controller('admin/attempts')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AttemptsListController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiContract('/v1/admin/attempts', 'get')
  async list(@Query() query: Record<string, unknown>) {
    const parsed = parseAttemptsFilter(query);
    if (!parsed.ok) throw new DomainError(400, 'VALIDATION_FAILED', 'Dados inválidos', { fields: parsed.fields });
    const { tracks, statuses, hasSignals, page, pageSize } = parsed.value;

    const where: Prisma.AttemptWhereInput = {
      ...(tracks && { track: { in: tracks } }),
      ...(statuses && { status: { in: statuses } }),
      ...(hasSignals !== undefined && { hasIntegritySignals: hasSignals }),
    };

    // Filtro, contagem e paginação no banco; `id` desempata tentativas com o mesmo `updatedAt`.
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.attempt.count({ where }),
      this.prisma.attempt.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          track: true,
          status: true,
          finalScore: true,
          updatedAt: true,
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { signals: true } },
        },
      }),
    ]);

    return {
      items: rows.map(({ _count, updatedAt, ...attempt }) => ({ ...attempt, signalCount: _count.signals, updatedAt: updatedAt.toISOString() })),
      page,
      pageSize,
      total,
    };
  }
}
