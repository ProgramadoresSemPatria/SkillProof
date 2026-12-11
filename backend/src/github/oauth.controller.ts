import { randomBytes, timingSafeEqual } from 'node:crypto';
import { Controller, Get, Inject, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { ApiContract } from '../common/openapi-contract';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config';
import { GithubOAuthService } from './oauth.service';

const STATE_COOKIE = 'github_oauth_state';
const STATE_TTL_MS = 10 * 60 * 1000;

function sameState(cookie: string | undefined, query: string | undefined): boolean {
  if (!cookie || !query || cookie.length !== query.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(cookie), Buffer.from(query));
}

@Controller('github')
@UseGuards(JwtAuthGuard)
export class GithubOAuthController {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly oauth: GithubOAuthService,
  ) {}

  @Get('connect')
  @ApiContract('/v1/github/connect', 'get')
  connect(@Res() res: Response) {
    const state = randomBytes(32).toString('hex');
    res.cookie(STATE_COOKIE, state, {
      httpOnly: true,
      secure: this.config.cookieSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: STATE_TTL_MS,
    });
    res.redirect(302, this.oauth.authorizeUrl(state));
  }

  @Get('callback')
  @ApiContract('/v1/github/callback', 'get')
  async callback(
    @Req() req: Request,
    @Res() res: Response,
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') error?: string,
  ) {
    const expected = req.cookies?.[STATE_COOKIE] as string | undefined;
    res.clearCookie(STATE_COOKIE, { httpOnly: true, secure: this.config.cookieSecure, sameSite: 'lax', path: '/' });

    const result =
      error || !code || !sameState(expected, state) ? 'GITHUB_OAUTH_FAILED' : await this.oauth.link(req.user!.sub, code);
    const query = result === 'connected' ? 'github=connected' : `github=error&code=${result}`;
    res.redirect(302, `${this.config.frontendOrigin}/dashboard?${query}`);
  }
}
