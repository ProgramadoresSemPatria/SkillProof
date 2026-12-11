import { Controller, Get, Param, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ApiContract } from '../common/openapi-contract';
import type { Locale } from '../review/domain/review';
import { VerificationService } from './verification.service';

const locale = (req: Request): Locale => (req.headers['accept-language']?.toLowerCase().startsWith('pt') ? 'pt' : 'en');

/** Verificação pública (VER-01..13): sem login, de propósito. */
@Controller('verify')
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  @Get(':code')
  @ApiContract('/v1/verify/{code}', 'get')
  verify(@Param('code') code: string, @Req() req: Request) {
    return this.verification.verify(code, locale(req));
  }
}
