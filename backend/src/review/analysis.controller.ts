import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { ApiContract } from '../common/openapi-contract';
import { AnalysisService } from './analysis.service';
import type { Locale } from './domain/review';

// I18N-01/02: português quando o Accept-Language começa com `pt`, senão inglês.
const locale = (req: Request): Locale => (req.headers['accept-language']?.toLowerCase().startsWith('pt') ? 'pt' : 'en');

@Controller('attempts/current/analysis')
@UseGuards(JwtAuthGuard)
export class AnalysisController {
  constructor(private readonly analysis: AnalysisService) {}

  @Get()
  @ApiContract('/v1/attempts/current/analysis', 'get')
  get(@Req() req: Request) {
    return this.analysis.state(req.user!.sub, locale(req));
  }
}
