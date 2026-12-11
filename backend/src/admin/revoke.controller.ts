import { Body, Controller, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { AdminGuard, JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { problemResponse, responseExample } from '../common/openapi-contract';
import { PrismaService } from '../prisma/prisma.service';
import { parseRevokeReason } from './domain/revoke-reason';

// Shape de topo do `RevokedCertificate` (o teste de contrato confere só o nível raiz).
export const revokedCertificateSchema = {
  type: 'object',
  required: ['code', 'status', 'revokedAt', 'revokeReason'],
  properties: Object.fromEntries(['code', 'status', 'revokedAt', 'revokeReason'].map((k) => [k, {}])),
};

const PATH = '/v1/admin/certificates/{code}/revoke';

@Controller('admin/certificates')
@UseGuards(JwtAuthGuard, AdminGuard)
export class RevokeController {
  constructor(private readonly prisma: PrismaService) {}

  @Post(':code/revoke')
  @HttpCode(200)
  @ApiResponse({
    status: 200,
    description: 'Certificado revogado; a verificação passa a mostrar Revogado (ADM-03)',
    content: {
      'application/json': {
        schema: revokedCertificateSchema,
        examples: { 'admin-revogar': { summary: 'admin-revogar', value: responseExample(PATH, 'post', '200', 'admin-revogar') } },
      },
    },
  })
  @ApiResponse(problemResponse(PATH, 'post', 400, 'Motivo ausente ou fora de 3 a 500 caracteres', ['erro-validacao']))
  @ApiResponse(problemResponse(PATH, 'post', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse(PATH, 'post', 403, 'Usuário sem role ADMIN (ADM-05)', ['sem-permissao']))
  @ApiResponse(problemResponse(PATH, 'post', 404, 'Certificado inexistente', ['certificado-nao-encontrado']))
  @ApiResponse({ status: 409, description: 'Certificado já revogado (`ALREADY_REVOKED`)' })
  async revoke(@Param('code') code: string, @Body() body: unknown) {
    const parsed = parseRevokeReason(body);
    if (!parsed.ok) throw new DomainError(400, 'VALIDATION_FAILED', 'Dados inválidos', { fields: parsed.fields });

    // O `revokedAt: null` no filtro torna a revogação atômica: de duas requisições simultâneas
    // só uma altera a linha, e a outra cai no 409 sem sobrescrever o motivo da primeira.
    const revokedAt = new Date();
    const { count } = await this.prisma.certificate.updateMany({
      where: { code, revokedAt: null },
      data: { revokedAt, revokeReason: parsed.reason },
    });
    if (count === 0) {
      const exists = await this.prisma.certificate.findUnique({ where: { code }, select: { id: true } });
      if (!exists) throw new DomainError(404, 'CERTIFICATE_NOT_FOUND', 'Certificado não encontrado');
      throw new DomainError(409, 'ALREADY_REVOKED', 'Certificado já revogado');
    }

    return { code, status: 'REVOKED' as const, revokedAt: revokedAt.toISOString(), revokeReason: parsed.reason };
  }
}
