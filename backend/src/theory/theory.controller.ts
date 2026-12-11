import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { ApiContract } from '../common/openapi-contract';
import { type Locale, TheoryService } from './theory.service';

// I18N-01/02: conteúdo em português quando o Accept-Language começa com `pt`, senão inglês.
const locale = (req: Request): Locale => (req.headers['accept-language']?.toLowerCase().startsWith('pt') ? 'pt' : 'en');

@Controller('attempts/current/theory')
@UseGuards(JwtAuthGuard)
export class TheoryController {
  constructor(private readonly theory: TheoryService) {}

  @Post('start')
  @HttpCode(200)
  @ApiContract('/v1/attempts/current/theory/start', 'post')
  start(@Req() req: Request) {
    return this.theory.start(req.user!.sub, locale(req));
  }

  @Get()
  @ApiContract('/v1/attempts/current/theory', 'get')
  get(@Req() req: Request) {
    return this.theory.state(req.user!.sub, locale(req));
  }

  @Post('answer')
  @HttpCode(200)
  @ApiContract('/v1/attempts/current/theory/answer', 'post')
  answer(@Req() req: Request, @Body() body: unknown) {
    return this.theory.answer(req.user!.sub, body, locale(req));
  }
}
