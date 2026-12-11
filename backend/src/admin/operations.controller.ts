import { Controller, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { AdminGuard, JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { problemResponse } from '../common/openapi-contract';
import { PrismaService } from '../prisma/prisma.service';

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
}
