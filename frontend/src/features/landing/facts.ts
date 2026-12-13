import { UNLIMITED_SECONDS } from '@/features/dashboard/use-countdown';
import type { PublicConfig } from '@/lib/config';

/**
 * Os números que a landing afirma (prazos, quantidades, pesos, notas mínimas). Vêm do GET /v1/config, que
 * já aplica o `DEMO_MODE` (DEMO-01): no ambiente de demo a página mostra os prazos do demo de verdade.
 */
export type LandingFacts = {
  theoryQuestionCount: number;
  theoryQuestionSeconds: number;
  challengeSteps: number;
  challengeSeconds: number;
  defenseQuestionCount: number;
  defenseAnswerSeconds: number;
  cooldownSeconds: number;
  /** Peso de cada etapa na nota final, em % inteiro. */
  weights: { theory: number; challenge: number; defense: number };
  stageMinimum: number;
  finalMinimum: number;
  maxTriesPerStage: number;
};

/**
 * Valores da certificação oficial, sem modo demo (THEO-01/03, CHAL-05, DEF-03/05, ATT-04, RES-01/02, ATT-06/07).
 * Só valem quando a API não responde: a página não fica sem números, e o aviso vai para o log do servidor.
 */
export const OFFICIAL_FACTS: LandingFacts = {
  theoryQuestionCount: 15,
  theoryQuestionSeconds: 180,
  challengeSteps: 3,
  challengeSeconds: 3600,
  defenseQuestionCount: 6,
  defenseAnswerSeconds: 240,
  cooldownSeconds: 3 * 24 * 3600,
  weights: { theory: 20, challenge: 40, defense: 40 },
  stageMinimum: 60,
  finalMinimum: 70,
  maxTriesPerStage: 2,
};

export function toLandingFacts(config: PublicConfig | null): LandingFacts {
  if (!config) {
    return OFFICIAL_FACTS;
  }
  const { timing, scoring } = config;
  return {
    theoryQuestionCount: timing.theoryQuestionCount,
    theoryQuestionSeconds: timing.theoryQuestionSeconds,
    challengeSteps: timing.challengeSteps,
    challengeSeconds: timing.challengeSeconds,
    defenseQuestionCount: timing.defenseQuestionCount,
    defenseAnswerSeconds: timing.defenseAnswerSeconds,
    cooldownSeconds: timing.cooldownSeconds,
    weights: {
      theory: Math.round(scoring.weights.theory * 100),
      challenge: Math.round(scoring.weights.challenge * 100),
      defense: Math.round(scoring.weights.defense * 100),
    },
    stageMinimum: scoring.stageMinimum,
    finalMinimum: scoring.finalMinimum,
    maxTriesPerStage: scoring.maxTriesPerStage,
  };
}

export type DurationUnit = 'days' | 'hours' | 'minutes' | 'seconds';

/** Maior unidade que divide o tempo sem sobra: 3600 s é "1 hora", 180 s é "3 minutos", 20 s é "20 segundos". */
export function durationParts(seconds: number): { unit: DurationUnit; count: number } {
  if (seconds > 0 && seconds % 86400 === 0) {
    return { unit: 'days', count: seconds / 86400 };
  }
  if (seconds > 0 && seconds % 3600 === 0) {
    return { unit: 'hours', count: seconds / 3600 };
  }
  if (seconds > 0 && seconds % 60 === 0) {
    return { unit: 'minutes', count: seconds / 60 };
  }
  return { unit: 'seconds', count: seconds };
}

/** Relógio "mm:ss" das telas de exemplo; `∞` para o prazo sem limite do modo demo. */
export function formatClock(seconds: number): string {
  if (seconds >= UNLIMITED_SECONDS) {
    return '∞';
  }
  const safe = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safe / 60);
  return `${String(minutes).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}
