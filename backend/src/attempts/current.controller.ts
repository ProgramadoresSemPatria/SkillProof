import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { problemResponse, responseExample } from '../common/openapi-contract';
import { PrismaService } from '../prisma/prisma.service';
import { attemptSummarySchema } from './attempts.controller';
import { attemptSummary } from './domain/attempt-summary';

@Controller('attempts/current')
@UseGuards(JwtAuthGuard)
export class CurrentAttemptController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiResponse({
    status: 200,
    description: 'Tentativa ativa ou a última encerrada (ATT-09)',
    content: {
      'application/json': {
        schema: attemptSummarySchema,
        examples: { 'tentativa-pausada': { summary: 'tentativa-pausada', value: responseExample('/v1/attempts/current', 'get', '200', 'tentativa-pausada') } },
      },
    },
  })
  @ApiResponse(problemResponse('/v1/attempts/current', 'get', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse('/v1/attempts/current', 'get', 404, 'Nenhuma tentativa', ['sem-tentativa']))
  async get(@Req() req: Request) {
    const userId = req.user!.sub;
    const attempt =
      (await this.prisma.attempt.findFirst({ where: { userId, status: { notIn: ['APPROVED', 'FAILED'] } } })) ??
      (await this.prisma.attempt.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } }));
    if (!attempt) throw new DomainError(404, 'NO_ACTIVE_ATTEMPT', 'Nenhuma tentativa');
    return attemptSummary(attempt);
  }
}
