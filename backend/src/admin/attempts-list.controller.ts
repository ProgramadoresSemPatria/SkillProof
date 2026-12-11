import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import type { Prisma } from '@prisma/client';
import { AdminGuard, JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { problemResponse, responseExample } from '../common/openapi-contract';
import { PrismaService } from '../prisma/prisma.service';
import { parseAttemptsFilter } from './domain/attempts-filter';

// Shape de topo do `AdminAttemptPage` (o teste de contrato confere só o nível raiz).
export const adminAttemptPageSchema = {
  type: 'object',
  required: ['items', 'page', 'pageSize', 'total'],
  properties: Object.fromEntries(['items', 'page', 'pageSize', 'total'].map((k) => [k, {}])),
};

const PATH = '/v1/admin/attempts';

@Controller('admin/attempts')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AttemptsListController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiResponse({
    status: 200,
    description: 'Página de tentativas, mais recentes primeiro (ADM-01)',
    content: {
      'application/json': {
        schema: adminAttemptPageSchema,
        examples: { 'admin-tentativas': { summary: 'admin-tentativas', value: responseExample(PATH, 'get', '200', 'admin-tentativas') } },
      },
    },
  })
  @ApiResponse(problemResponse(PATH, 'get', 400, 'Filtro ou paginação inválidos', ['erro-validacao']))
  @ApiResponse(problemResponse(PATH, 'get', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse(PATH, 'get', 403, 'Usuário sem role ADMIN (ADM-05)', ['sem-permissao']))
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
