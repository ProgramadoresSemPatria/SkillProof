import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { localeOf } from '../../../common/domain/locale';
import { JwtAuthGuard } from '../../auth/guards/guards';
import { ApiContract } from '../../../common/openapi-contract';
import { AnalysisService } from '../services/analysis.service';

@Controller('attempts/current/analysis')
@UseGuards(JwtAuthGuard)
export class AnalysisController {
  constructor(private readonly analysis: AnalysisService) {}

  @Get()
  @ApiContract('/v1/attempts/current/analysis', 'get')
  get(@Req() req: Request) {
    return this.analysis.state(req.user!.sub, localeOf(req));
  }
}
