export const PASS_MARK = 60;
export const APPROVAL_MARK = 70;
export const POINTS_PER_STEP = 20;
export const MAX_STEPS = 3;
export const MAX_REVIEW_SCORE = 40;
export const STAGE_WEIGHTS = { theory: 0.2, challenge: 0.4, defense: 0.4 } as const;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function challengeScore(stepsDone: number, reviewScore: number): number {
  const steps = clamp(Math.trunc(stepsDone), 0, MAX_STEPS);
  return steps * POINTS_PER_STEP + clamp(Math.round(reviewScore), 0, MAX_REVIEW_SCORE);
}

const DEFENSE_MAX = {
  CODE_UNDERSTANDING: 25,
  DECISION_JUSTIFICATION: 25,
  CONCEPT_MASTERY: 20,
  PROBLEM_IDENTIFICATION: 15,
  IMPROVEMENT_PROPOSALS: 15,
} as const;

export interface CriterionScore {
  id: keyof typeof DEFENSE_MAX;
  score: number;
  maxScore: number;
}

export function defenseScore(criteria: readonly CriterionScore[]): number {
  const missing = new Set(Object.keys(DEFENSE_MAX));
  let sum = 0;
  for (const { id, score, maxScore } of criteria) {
    if (!missing.delete(id) || maxScore !== DEFENSE_MAX[id] ||
        !Number.isInteger(score) || score < 0 || score > maxScore) {
      throw new Error(`Critério inválido na defesa: ${id}`);
    }
    sum += score;
  }
  if (missing.size) throw new Error('Defesa incompleta');
  return sum;
}

export function finalScore(
  theory: number,
  challenge: number,
  defense: number,
): { score: number; approved: boolean } {
  // 0,2/0,4/0,4 em inteiros, para não perder o limite 69,5 → 70 com ponto flutuante.
  const score = Math.round((2 * theory + 4 * challenge + 4 * defense) / 10);
  const noStageBelowMark = [theory, challenge, defense].every((s) => s >= PASS_MARK);
  return { score, approved: score >= APPROVAL_MARK && noStageBelowMark };
}
