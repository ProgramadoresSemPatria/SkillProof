import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { ApiContract } from '../common/openapi-contract';
import { PrismaService } from '../prisma/prisma.service';
import { attemptSummary } from './domain/attempt-summary';

@Controller('attempts/current')
@UseGuards(JwtAuthGuard)
export class CurrentAttemptController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiContract('/v1/attempts/current', 'get')
  async get(@Req() req: Request) {
    const userId = req.user!.sub;
    const attempt =
      (await this.prisma.attempt.findFirst({ where: { userId, status: { notIn: ['APPROVED', 'FAILED'] } } })) ??
      (await this.prisma.attempt.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } }));
    if (!attempt) throw new DomainError(404, 'NO_ACTIVE_ATTEMPT', 'Nenhuma tentativa');
    return attemptSummary(attempt);
  }
}
