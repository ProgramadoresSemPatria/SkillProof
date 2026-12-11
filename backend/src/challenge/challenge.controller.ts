import { Body, Controller, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { ApiContract } from '../common/openapi-contract';
import { ChallengeService } from './challenge.service';

@Controller('attempts/current/challenge')
@UseGuards(JwtAuthGuard)
export class ChallengeController {
  constructor(private readonly challenge: ChallengeService) {}

  @Post('start')
  @HttpCode(202)
  @ApiContract('/v1/attempts/current/challenge/start', 'post')
  start(@Req() req: Request, @Body() body: unknown) {
    return this.challenge.start(req.user!.sub, body);
  }

  @Post('retry-provision')
  @HttpCode(202)
  @ApiContract('/v1/attempts/current/challenge/retry-provision', 'post')
  retryProvision(@Req() req: Request) {
    return this.challenge.retryProvision(req.user!.sub);
  }

  @Post('steps/:n/submit')
  @HttpCode(202)
  @ApiContract('/v1/attempts/current/challenge/steps/{n}/submit', 'post')
  submit(@Req() req: Request, @Param('n') n: string) {
    return this.challenge.submit(req.user!.sub, Number(n));
  }
}
