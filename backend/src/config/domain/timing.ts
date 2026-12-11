const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface Timing {
  pipelineTimeoutMs: number;
  theoryQuestionMs: number;
  challengeMs: number;
  defenseStartMs: number;
  defenseAnswerMs: number;
  defenseQuestions: number;
  graceMs: number;
}

const NORMAL: Timing = {
  pipelineTimeoutMs: 10 * MINUTE,
  theoryQuestionMs: 3 * MINUTE,
  challengeMs: HOUR,
  defenseStartMs: DAY,
  defenseAnswerMs: 4 * MINUTE,
  defenseQuestions: 6,
  graceMs: 3 * DAY,
};

const DEMO: Timing = {
  pipelineTimeoutMs: NORMAL.pipelineTimeoutMs,
  theoryQuestionMs: 20 * SECOND,
  challengeMs: 5 * MINUTE,
  defenseStartMs: NORMAL.defenseStartMs,
  defenseAnswerMs: 60 * SECOND,
  defenseQuestions: 3,
  graceMs: 0,
};

export function timing(demoMode: boolean): Timing {
  return demoMode ? DEMO : NORMAL;
}
