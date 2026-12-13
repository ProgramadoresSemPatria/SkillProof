import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { DomainError } from '../../../common/errors/domain-error';
import { requestExample, responseExample, officialContract } from '../../../common/openapi-contract';
import { problemSchema } from '../../../common/dto/problem.schema';
import { SIGNUP_RATE_LIMIT_MAX_ATTEMPTS, SIGNUP_RATE_LIMIT_TTL_MS } from '../domain/login-rate-limit';
import { LoginThrottlerGuard } from '../guards/login-throttler.guard';
import { validateSignup } from '../domain/signup-validation';
import { SignupService } from '../services/signup.service';

@Controller('auth')
export class SignupController {
  constructor(private readonly signupService: SignupService) {}

  @Post('signup')
  @HttpCode(201)
  @UseGuards(LoginThrottlerGuard)
  @Throttle({ default: { ttl: SIGNUP_RATE_LIMIT_TTL_MS, limit: SIGNUP_RATE_LIMIT_MAX_ATTEMPTS } })
  @ApiBody({
    schema: officialContract.components.schemas.SignupRequest,
    examples: { cadastro: { summary: 'cadastro', value: requestExample('/v1/auth/signup', 'post', 'cadastro') } },
  })
  @ApiResponse({
    status: 201,
    description: 'Conta criada. Não abre sessão e não define cookies; o cliente entra pelo login',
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
  @ApiResponse({
    status: 429,
    description: 'Muitos cadastros a partir do mesmo IP em pouco tempo',
    content: { 'application/problem+json': { schema: problemSchema } },
  })
  async signup(@Body() body: Record<string, unknown>) {
    const validation = validateSignup(body ?? {});
    if (!validation.ok) {
      const title = validation.code === 'PASSWORD_TOO_SHORT' ? 'Senha muito curta' : 'Dados inválidos';
      throw new DomainError(400, validation.code, title, validation.details);
    }

    await this.signupService.signup(validation.value);
  }
}
