import { Controller, HttpCode, Inject, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { DomainError } from '../../../common/errors/domain-error';
import type { AppConfig } from '../../../infra/config/config';
import { APP_CONFIG } from '../../../infra/config/config.module';
import { requestExample, responseExample, officialContract } from '../../../common/openapi-contract';
import { problemSchema } from '../../../common/dto/problem.schema';
import { buildMe } from '../domain/me';
import { meResponseSchema } from '../dto/me.schema';
import { LOGIN_RATE_LIMIT_MAX_ATTEMPTS, LOGIN_RATE_LIMIT_TTL_MS } from '../domain/login-rate-limit';
import { validateLogin } from '../domain/login-validation';
import { LoginThrottlerGuard } from '../guards/login-throttler.guard';
import { clearSessionCookies, setSessionCookies } from '../session-cookies';
import { SessionService } from '../services/session.service';

@Controller('auth')
export class SessionController {
  constructor(
    private readonly sessionService: SessionService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Post('login')
  @HttpCode(200)
  @UseGuards(LoginThrottlerGuard)
  @Throttle({ default: { ttl: LOGIN_RATE_LIMIT_TTL_MS, limit: LOGIN_RATE_LIMIT_MAX_ATTEMPTS } })
  @ApiBody({
    schema: officialContract.components.schemas.LoginRequest,
    examples: { login: { summary: 'login', value: requestExample('/v1/auth/login', 'post', 'login') } },
  })
  @ApiOkResponse({
    description: 'Autenticado; cookies de sessão definidos',
    headers: { 'Set-Cookie': officialContract.components.headers.SetSessionCookies },
    schema: meResponseSchema,
    examples: {
      'dashboard-em-andamento': {
        summary: 'dashboard-em-andamento',
        value: responseExample('/v1/auth/login', 'post', '200', 'dashboard-em-andamento'),
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validação falhou',
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: {
          'erro-validacao': { summary: 'erro-validacao', value: responseExample('/v1/auth/login', 'post', '400', 'erro-validacao') },
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Credenciais inválidas. Mesma resposta para e-mail inexistente e senha errada.',
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: {
          'credenciais-invalidas': {
            summary: 'credenciais-invalidas',
            value: responseExample('/v1/auth/login', 'post', '401', 'credenciais-invalidas'),
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 423,
    description: 'Login bloqueado por 15 minutos após 5 erros',
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: {
          'login-bloqueado': { summary: 'login-bloqueado', value: responseExample('/v1/auth/login', 'post', '423', 'login-bloqueado') },
        },
      },
    },
  })
  @ApiResponse({
    status: 429,
    description: 'Muitas tentativas de login a partir do mesmo IP (ISSUE-70)',
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: {
          'muitas-tentativas': { summary: 'muitas-tentativas', value: responseExample('/v1/auth/login', 'post', '429', 'muitas-tentativas') },
        },
      },
    },
  })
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
  @ApiResponse({
    status: 204,
    description: 'Novos cookies de sessão definidos',
    headers: { 'Set-Cookie': officialContract.components.headers.SetSessionCookies },
  })
  @ApiResponse({
    status: 401,
    description: 'Refresh ausente, revogado ou expirado (AUTH-07)',
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: { 'nao-autenticado': { summary: 'nao-autenticado', value: responseExample('/v1/auth/refresh', 'post', '401', 'nao-autenticado') } },
      },
    },
  })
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
  @ApiResponse({
    status: 204,
    description: 'Sessão encerrada',
    headers: { 'Set-Cookie': officialContract.components.headers.ClearSessionCookies },
  })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.refresh_token as string | undefined;
    await this.sessionService.logout(refreshToken);
    clearSessionCookies(res, this.config);
  }
}
