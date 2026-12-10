import { Body, Controller, HttpCode, Inject, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config';
import { DomainError } from '../common/domain-error';
import { buildMe } from './domain/me';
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
