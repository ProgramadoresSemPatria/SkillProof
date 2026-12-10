import { Controller, Get, Inject } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { responseExample } from '../common/openapi-contract';
import { APPROVAL_MARK, MAX_STEPS, PASS_MARK } from '../results/domain/scores';
import { THEORY_QUESTION_COUNT } from '../theory/domain/theory';
import type { AppConfig } from './config';
import { APP_CONFIG } from './config.module';
import { timing } from './domain/timing';

const seconds = (ms: number) => Math.round(ms / 1000);

/** DEMO-01/DEMO-02: tempos efetivos e regras de nota que o web mostra (e o selo "Modo demo"). */
export function publicConfig(demoMode: boolean) {
  const t = timing(demoMode);
  return {
    demoMode,
    timing: {
      theoryQuestionCount: THEORY_QUESTION_COUNT,
      theoryQuestionSeconds: seconds(t.theoryQuestionMs),
      challengeSteps: MAX_STEPS,
      challengeSeconds: seconds(t.challengeMs),
      defenseStartWindowSeconds: 86_400, // DEF-01: 24 h nos dois modos
      defenseQuestionCount: t.defenseQuestions,
      defenseAnswerSeconds: seconds(t.defenseAnswerMs),
      cooldownSeconds: seconds(t.graceMs),
    },
    scoring: {
      weights: { theory: 0.2, challenge: 0.4, defense: 0.4 },
      stageMinimum: PASS_MARK,
      finalMinimum: APPROVAL_MARK,
      maxTriesPerStage: 2,
    },
  };
}

@Controller('config')
export class ConfigController {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  @Get()
  @ApiResponse({
    status: 200,
    description: 'Modo demo, tempos e limites de nota (DEMO-01, DEMO-02)',
    content: {
      'application/json': {
        schema: { type: 'object', required: ['demoMode', 'timing', 'scoring'], properties: { demoMode: { type: 'boolean' }, timing: {}, scoring: {} } },
        examples: Object.fromEntries(
          ['modo-demo', 'normal'].map((key) => [key, { summary: key, value: responseExample('/v1/config', 'get', '200', key) }]),
        ),
      },
    },
  })
  get() {
    return publicConfig(this.config.demoMode);
  }
}
