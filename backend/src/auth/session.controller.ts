import { Controller, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError } from '../common/domain-error';
import type { AppConfig } from '../config/config';
import { APP_CONFIG } from '../config/config.module';
import { buildMe } from './domain/me';
import { validateLogin } from './domain/login-validation';
import { clearSessionCookies, setSessionCookies } from './session-cookies';
import { SessionService } from './session.service';

@Controller('auth')
export class SessionController {
  constructor(
    private readonly sessionService: SessionService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const validation = validateLogin((req.body as Record<string, unknown>) ?? {});
    if (!validation.ok) {
      throw new DomainError(400, 'VALIDATION_FAILED', 'Dados inválidos', { fields: validation.fields });
    }

    const { user, accessToken, refreshToken } = await this.sessionService.login(
      validation.value.email,
      validation.value.password,
    );
    setSessionCookies(res, this.config, accessToken, refreshToken);
    return buildMe({ id: user.id, name: user.name, email: user.email, role: user.role }, new Date());
  }

  @Post('refresh')
  @HttpCode(204)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.refresh_token as string | undefined;
    if (!refreshToken) {
      throw new DomainError(401, 'UNAUTHENTICATED', 'Sessão inválida');
    }

    const tokens = await this.sessionService.refresh(refreshToken);
    setSessionCookies(res, this.config, tokens.accessToken, tokens.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.refresh_token as string | undefined;
    await this.sessionService.logout(refreshToken);
    clearSessionCookies(res, this.config);
  }
}
