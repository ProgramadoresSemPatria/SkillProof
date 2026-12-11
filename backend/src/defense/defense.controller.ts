import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { ApiContract } from '../common/openapi-contract';
import type { Locale } from '../review/domain/review';
import { DefenseService } from './defense.service';

// I18N-01/02: português quando o Accept-Language começa com `pt`, senão inglês.
const locale = (req: Request): Locale => (req.headers['accept-language']?.toLowerCase().startsWith('pt') ? 'pt' : 'en');

@Controller('attempts/current/defense')
@UseGuards(JwtAuthGuard)
export class DefenseController {
  constructor(private readonly defense: DefenseService) {}

  @Get()
  @ApiContract('/v1/attempts/current/defense', 'get')
  get(@Req() req: Request) {
    return this.defense.state(req.user!.sub, locale(req));
  }

  @Post('start')
  @HttpCode(202)
  @ApiContract('/v1/attempts/current/defense/start', 'post')
  start(@Req() req: Request) {
    return this.defense.start(req.user!.sub, locale(req));
  }

  @Post('answer')
  @HttpCode(202)
  @ApiContract('/v1/attempts/current/defense/answer', 'post')
  answer(@Req() req: Request, @Body() body: unknown) {
    return this.defense.answer(req.user!.sub, body, locale(req));
  }
}
