import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards';
import { problemResponse, responseExample } from '../common/openapi-contract';
import { type Locale, TheoryService } from './theory.service';

const FIELDS = ['status', 'tryNumber', 'maxTries', 'totalQuestions', 'answeredCount', 'current', 'lastExpiredIndex', 'result', 'serverTime'];
const theoryStateSchema = { type: 'object', required: FIELDS, properties: Object.fromEntries(FIELDS.map((k) => [k, {}])) };

function theoryResponse(path: string, method: 'get' | 'post', description: string, keys: string[]) {
  return {
    status: 200,
    description,
    content: {
      'application/json': {
        schema: theoryStateSchema,
        examples: Object.fromEntries(keys.map((key) => [key, { summary: key, value: responseExample(path, method, '200', key) }])),
      },
    },
  };
}

// I18N-01/02: conteúdo em português quando o Accept-Language começa com `pt`, senão inglês.
const locale = (req: Request): Locale => (req.headers['accept-language']?.toLowerCase().startsWith('pt') ? 'pt' : 'en');

@Controller('attempts/current/theory')
@UseGuards(JwtAuthGuard)
export class TheoryController {
  constructor(private readonly theory: TheoryService) {}

  @Post('start')
  @HttpCode(200)
  @ApiResponse(theoryResponse('/v1/attempts/current/theory/start', 'post', 'Teoria em andamento (THEO-01, THEO-10)', ['teoria']))
  @ApiResponse(problemResponse('/v1/attempts/current/theory/start', 'post', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse('/v1/attempts/current/theory/start', 'post', 404, 'Nenhuma tentativa', ['sem-tentativa']))
  @ApiResponse(
    problemResponse('/v1/attempts/current/theory/start', 'post', 409, 'Transição inválida ou tentativa pausada', ['transicao-invalida', 'tentativa-pausada']),
  )
  start(@Req() req: Request) {
    return this.theory.start(req.user!.sub, locale(req));
  }

  @Get()
  @ApiResponse(
    theoryResponse('/v1/attempts/current/theory', 'get', 'Estado da teoria (THEO-02..08, THEO-11)', [
      'teoria-nao-iniciada',
      'teoria',
      'teoria-questao-expirada',
      'teoria-refazer',
      'teoria-reprovada',
      'teoria-aprovada',
    ]),
  )
  @ApiResponse(problemResponse('/v1/attempts/current/theory', 'get', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse('/v1/attempts/current/theory', 'get', 404, 'Nenhuma tentativa', ['sem-tentativa']))
  get(@Req() req: Request) {
    return this.theory.state(req.user!.sub, locale(req));
  }

  @Post('answer')
  @HttpCode(200)
  @ApiResponse(theoryResponse('/v1/attempts/current/theory/answer', 'post', 'Resposta registrada (THEO-04, THEO-07..09)', ['proxima-questao']))
  @ApiResponse(problemResponse('/v1/attempts/current/theory/answer', 'post', 400, 'Corpo inválido', ['erro-validacao']))
  @ApiResponse(problemResponse('/v1/attempts/current/theory/answer', 'post', 401, 'JWT ausente ou expirado (AUTH-07)', ['nao-autenticado']))
  @ApiResponse(problemResponse('/v1/attempts/current/theory/answer', 'post', 404, 'Nenhuma tentativa', ['sem-tentativa']))
  @ApiResponse(
    problemResponse('/v1/attempts/current/theory/answer', 'post', 409, 'Questão não é a atual ou tentativa pausada', ['questao-expirada', 'tentativa-pausada']),
  )
  answer(@Req() req: Request, @Body() body: unknown) {
    return this.theory.answer(req.user!.sub, body, locale(req));
  }
}
