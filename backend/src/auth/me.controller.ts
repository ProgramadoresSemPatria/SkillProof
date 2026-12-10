import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { responseExample } from '../common/openapi-contract';
import { problemSchema } from '../common/problem.schema';
import { buildMe } from './domain/me';
import { meResponseSchema } from './me.schema';
import { JwtAuthGuard } from './guards';

@Controller('me')
export class MeController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({
    description: 'Estado do usuário',
    schema: meResponseSchema,
    examples: {
      'escolha-trilha-sem-github': {
        summary: 'escolha-trilha-sem-github',
        value: responseExample('/v1/me', 'get', '200', 'escolha-trilha-sem-github'),
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'JWT ausente ou expirado (AUTH-07)',
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: { 'nao-autenticado': { summary: 'nao-autenticado', value: responseExample('/v1/me', 'get', '401', 'nao-autenticado') } },
      },
    },
  })
  async me(@Req() req: Request) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: req.user!.sub }, include: { github: true } });
    const github = user.github ? { login: user.github.login } : null;
    return buildMe({ id: user.id, name: user.name, email: user.email, role: user.role }, new Date(), github);
  }
}
