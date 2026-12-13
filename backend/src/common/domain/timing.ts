import { THEORY_QUESTION_COUNT } from '../../features/theory/domain/theory';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface Timing {
  pipelineTimeoutMs: number;
  theoryQuestions: number;
  theoryQuestionMs: number;
  challengeMs: number;
  defenseStartMs: number;
  defenseAnswerMs: number;
  defenseQuestions: number;
  graceMs: number;
}

const NORMAL: Timing = {
  pipelineTimeoutMs: 10 * MINUTE,
  theoryQuestions: THEORY_QUESTION_COUNT,
  theoryQuestionMs: 3 * MINUTE,
  challengeMs: HOUR,
  defenseStartMs: DAY,
  defenseAnswerMs: 4 * MINUTE,
  defenseQuestions: 6,
  graceMs: 3 * DAY,
};

// shortcut: "sem limite" é 1 ano, não Infinity: os prazos viram Date no banco e atraso de job; troque por um prazo nulo se um dia valer mais que isso.
const UNLIMITED = 365 * DAY;

const DEMO: Timing = {
  pipelineTimeoutMs: NORMAL.pipelineTimeoutMs, // espera do GitHub Actions, não é limite do candidato
  theoryQuestions: 5,
  theoryQuestionMs: UNLIMITED,
  challengeMs: UNLIMITED,
  defenseStartMs: UNLIMITED,
  defenseAnswerMs: UNLIMITED,
  defenseQuestions: 3,
  graceMs: 0,
};

export function timing(demoMode: boolean): Timing {
  return demoMode ? DEMO : NORMAL;
}
