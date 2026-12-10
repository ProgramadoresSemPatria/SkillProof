import { Body, Controller, HttpCode, Inject, Post, Req, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { DomainError } from '../common/domain-error';
import { problemResponse, responseExample } from '../common/openapi-contract';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config';
import { PrismaService } from '../prisma/prisma.service';
import { attemptSummary } from './domain/attempt-summary';
import { canStartAttempt, type Track } from './domain/eligibility';
import { loadUserState } from './user-state';

const TRACKS: Track[] = ['AI_ENGINEER', 'FULL_STACK', 'DATA_ENGINEER'];

// Shape de topo do `AttemptSummary` (o teste de contrato confere só o nível raiz).
export const attemptSummarySchema = {
  type: 'object',
  required: ['id', 'track', 'status', 'pausedFrom', 'paused', 'startedAt', 'currentStage', 'nextDeadlineAt', 'stages', 'challenge'],
  properties: Object.fromEntries(
    ['id', 'track', 'status', 'pausedFrom', 'paused', 'startedAt', 'currentStage', 'nextDeadlineAt', 'stages', 'challenge'].map((k) => [k, {}]),
  ),
};

function isActiveAttemptConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Controller('attempts')
@UseGuards(JwtAuthGuard)
export class AttemptsController {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Post()
  @HttpCode(201)
  @ApiResponse({
    status: 201,
    description: 'Tentativa criada em THEORY (ATT-01)',
    content: {
      'application/json': {
        schema: attemptSummarySchema,
        examples: { 'tentativa-criada': { summary: 'tentativa-criada', value: responseExample('/v1/attempts', 'post', '201', 'tentativa-criada') } },
      },
    },
  })
  @ApiResponse(problemResponse('/v1/attempts', 'post', 400, 'Role inválida', ['erro-validacao']))
  @ApiResponse(problemResponse('/v1/attempts', 'post', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(
    problemResponse('/v1/attempts', 'post', 409, 'Tentativa ativa, carência ou certificado válido (ATT-02, ATT-03, ATT-05)', [
      'em-carencia',
      'tentativa-ativa',
      'ja-certificado',
    ]),
  )
  async create(@Req() req: Request, @Body() body: unknown) {
    const track = (body as { track?: unknown } | undefined)?.track;
    if (!TRACKS.includes(track as Track)) {
      throw new DomainError(400, 'VALIDATION_FAILED', 'Dados inválidos', { fields: [{ field: 'track', code: 'INVALID_ENUM' }] });
    }

    const userId = req.user!.sub;
    const now = new Date();
    const state = await loadUserState(this.prisma, userId, this.config.frontendOrigin);
    const eligibility = canStartAttempt(
      { hasActiveAttempt: Boolean(state.activeAttempt), cooldownUntil: state.cooldownUntil, certifiedTrack: state.certifiedTrack, certificate: state.certificate },
      now,
      track as Track,
    );
    if (!eligibility.ok) {
      switch (eligibility.reason) {
        case 'ACTIVE_ATTEMPT':
          throw new DomainError(409, 'ATTEMPT_ALREADY_ACTIVE', 'Já existe uma tentativa em andamento');
        case 'COOLDOWN':
          throw new DomainError(409, 'COOLDOWN_ACTIVE', 'Em carência', { until: eligibility.until.toISOString() });
        default:
          // VALID_CERTIFICATE (ATT-05) e ROLE_LOCKED (CERT-05): o contrato só tem ALREADY_CERTIFIED.
          throw new DomainError(409, 'ALREADY_CERTIFIED', 'Usuário já certificado', { track: state.certifiedTrack ?? state.certificate?.track });
      }
    }

    try {
      const attempt = await this.prisma.attempt.create({ data: { userId, track: track as Track, status: 'THEORY' } });
      return attemptSummary(attempt);
    } catch (error) {
      // Corrida entre duas requisições: o índice único parcial one_active_attempt barra a segunda (ATT-02).
      if (isActiveAttemptConflict(error)) {
        throw new DomainError(409, 'ATTEMPT_ALREADY_ACTIVE', 'Já existe uma tentativa em andamento');
      }
      throw error;
    }
  }
}
