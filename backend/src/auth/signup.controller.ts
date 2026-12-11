import { Body, Controller, HttpCode, Inject, Post, Res } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config';
import { DomainError } from '../common/domain-error';
import { requestExample, responseExample, officialContract } from '../common/openapi-contract';
import { problemSchema } from '../common/problem.schema';
import { buildMe } from './domain/me';
import { meResponseSchema } from './me.schema';
import { validateSignup } from './domain/signup-validation';
import { setSessionCookies } from './session-cookies';
import { SignupService } from './signup.service';

@Controller('auth')
export class SignupController {
  constructor(
    private readonly signupService: SignupService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Post('signup')
  @HttpCode(201)
  @ApiBody({
    schema: officialContract.components.schemas.SignupRequest,
    examples: { cadastro: { summary: 'cadastro', value: requestExample('/v1/auth/signup', 'post', 'cadastro') } },
  })
  @ApiCreatedResponse({
    description: 'Conta criada; cookies de sessão definidos',
    headers: { 'Set-Cookie': officialContract.components.headers.SetSessionCookies },
    schema: meResponseSchema,
    examples: { cadastro: { summary: 'cadastro', value: responseExample('/v1/auth/signup', 'post', '201', 'cadastro') } },
  })
  @ApiResponse({
    status: 400,
    description: 'Validação falhou. Senha curta devolve sempre PASSWORD_TOO_SHORT, não o VALIDATION_FAILED genérico.',
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: {
          'senha-curta': { summary: 'senha-curta', value: responseExample('/v1/auth/signup', 'post', '400', 'senha-curta') },
          'erro-validacao': { summary: 'erro-validacao', value: responseExample('/v1/auth/signup', 'post', '400', 'erro-validacao') },
        },
      },
    },
  })
  @ApiResponse({
    status: 409,
    description: 'E-mail já cadastrado',
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: {
          'email-duplicado': { summary: 'email-duplicado', value: responseExample('/v1/auth/signup', 'post', '409', 'email-duplicado') },
        },
      },
    },
  })
  async signup(@Body() body: Record<string, unknown>, @Res({ passthrough: true }) res: Response) {
    const validation = validateSignup(body ?? {});
    if (!validation.ok) {
      const title = validation.code === 'PASSWORD_TOO_SHORT' ? 'Senha muito curta' : 'Dados inválidos';
      throw new DomainError(400, validation.code, title, validation.details);
    }

    const { user, accessToken, refreshToken } = await this.signupService.signup(validation.value);
    setSessionCookies(res, this.config, accessToken, refreshToken);
    return buildMe({ id: user.id, name: user.name, email: user.email, role: user.role }, new Date());
  }
}
