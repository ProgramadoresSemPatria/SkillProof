import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../auth/guards/guards';
import { LoginThrottlerGuard } from '../../auth/guards/login-throttler.guard';
import { ApiContract } from '../../../common/openapi-contract';
import { IntegrityService } from '../services/integrity.service';

@Controller('attempts/current/signals')
@UseGuards(JwtAuthGuard, LoginThrottlerGuard)
export class SignalsController {
  constructor(private readonly integrity: IntegrityService) {}

  // Um sinal real é raro; o teto só barra o laço que enche o banco (cada sinal grava duas linhas).
  @Post()
  @Throttle({ default: { ttl: 60_000, limit: 120 } })
  @HttpCode(204)
  @ApiContract('/v1/attempts/current/signals', 'post')
  record(@Req() req: Request, @Body() body: unknown) {
    return this.integrity.record(req.user!.sub, body);
  }
}
