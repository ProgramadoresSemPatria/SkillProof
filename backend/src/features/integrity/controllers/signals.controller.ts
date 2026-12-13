import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../auth/guards/guards';
import { ApiContract } from '../../../common/openapi-contract';
import { IntegrityService } from '../services/integrity.service';

@Controller('attempts/current/signals')
@UseGuards(JwtAuthGuard)
export class SignalsController {
  constructor(private readonly integrity: IntegrityService) {}

  @Post()
  @HttpCode(204)
  @ApiContract('/v1/attempts/current/signals', 'post')
  record(@Req() req: Request, @Body() body: unknown) {
    return this.integrity.record(req.user!.sub, body);
  }
}
