import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../auth/guards/guards';
import { DomainError } from '../../../common/errors/domain-error';
import { ApiContract } from '../../../common/openapi-contract';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { attemptSummary } from '../domain/attempt-summary';
import { currentAttempt } from '../user-state';

@Controller('attempts/current')
@UseGuards(JwtAuthGuard)
export class CurrentAttemptController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiContract('/v1/attempts/current', 'get')
  async get(@Req() req: Request) {
    const attempt = await currentAttempt(this.prisma, req.user!.sub);
    if (!attempt) throw new DomainError(404, 'NO_ACTIVE_ATTEMPT', 'Nenhuma tentativa');
    return attemptSummary(attempt);
  }
}
