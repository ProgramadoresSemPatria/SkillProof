import { Body, Controller, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { AdminGuard, JwtAuthGuard } from '../../auth/guards/guards';
import { DomainError } from '../../../common/errors/domain-error';
import { ApiContract } from '../../../common/openapi-contract';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { parseRevokeReason } from '../domain/revoke-reason';

@Controller('admin/certificates')
@UseGuards(JwtAuthGuard, AdminGuard)
export class RevokeController {
  constructor(private readonly prisma: PrismaService) {}

  @Post(':code/revoke')
  @HttpCode(200)
  @ApiContract('/v1/admin/certificates/{code}/revoke', 'post')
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
