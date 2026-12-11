import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { ApiContract } from '../common/openapi-contract';
import type { Locale } from '../review/domain/review';
import { ResultsService } from './results.service';

const locale = (req: Request): Locale => (req.headers['accept-language']?.toLowerCase().startsWith('pt') ? 'pt' : 'en');

@Controller('attempts/current/result')
@UseGuards(JwtAuthGuard)
export class ResultsController {
  constructor(private readonly results: ResultsService) {}

  @Get()
  @ApiContract('/v1/attempts/current/result', 'get')
  get(@Req() req: Request) {
    return this.results.result(req.user!.sub, locale(req));
  }
}
