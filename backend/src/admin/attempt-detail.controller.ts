import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { AdminGuard, JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { problemResponse, responseExample } from '../common/openapi-contract';
import { PrismaService } from '../prisma/prisma.service';
import { loadAttemptDetail } from './attempt-detail.loader';

const REQUIRED = ['id', 'user', 'track', 'status', 'pausedFrom', 'createdAt', 'updatedAt', 'endedAt', 'stageTries', 'scores', 'certificate', 'repoUrl', 'signals', 'alerts', 'llmCostUsdMicros', 'timeline'];

// Shape de topo do `AdminAttemptDetail` (o teste de contrato confere só o nível raiz).
export const adminAttemptDetailSchema = {
  type: 'object',
  required: REQUIRED,
  properties: Object.fromEntries(REQUIRED.map((k) => [k, {}])),
};

const PATH = '/v1/admin/attempts/{id}';

@Controller('admin/attempts')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AttemptDetailController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':id')
  @ApiResponse({
    status: 200,
    description: 'Detalhe da tentativa com sinais de integridade e alertas (ADM-02, INT-04)',
    content: {
      'application/json': {
        schema: adminAttemptDetailSchema,
        examples: { 'admin-detalhe': { summary: 'admin-detalhe', value: responseExample(PATH, 'get', '200', 'admin-detalhe') } },
      },
    },
  })
  @ApiResponse(problemResponse(PATH, 'get', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse(PATH, 'get', 403, 'Usuário sem role ADMIN (ADM-05)', ['sem-permissao']))
  @ApiResponse(problemResponse(PATH, 'get', 404, 'Tentativa inexistente', ['nao-encontrado']))
  async get(@Param('id') id: string) {
    const detail = await loadAttemptDetail(this.prisma, id);
    if (!detail) throw new DomainError(404, 'NOT_FOUND', 'Tentativa não encontrada');
    return detail;
  }
}
