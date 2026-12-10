import { describe, expect, it } from 'vitest';
import {
  challengeScore,
  type CriterionScore,
  defenseScore,
  finalScore,
} from './scores';

describe('challengeScore', () => {
  it('CHAL-18 dá 20 pontos por etapa concluída, até 60', () => {
    expect([0, 1, 2, 3].map((n) => challengeScore(n, 0))).toEqual([0, 20, 40, 60]);
    expect(challengeScore(5, 0)).toBe(60);
  });

  it('REV-04 soma o review (0 a 40) e libera a defesa em 60', () => {
    expect(challengeScore(3, 40)).toBe(100);
    expect(challengeScore(1, 39)).toBe(59);
    expect(challengeScore(1, 40)).toBe(60);
    expect(challengeScore(0, 99)).toBe(40);
  });

  it('REV-05 nota de desafio abaixo de 60 é reprovação da etapa', () => {
    expect(challengeScore(2, 19)).toBeLessThan(60);
  });
});

describe('defenseScore', () => {
  const criteria: CriterionScore[] = [
    { id: 'CODE_UNDERSTANDING', score: 23, maxScore: 25 },
    { id: 'DECISION_JUSTIFICATION', score: 21, maxScore: 25 },
    { id: 'CONCEPT_MASTERY', score: 17, maxScore: 20 },
    { id: 'PROBLEM_IDENTIFICATION', score: 13, maxScore: 15 },
    { id: 'IMPROVEMENT_PROPOSALS', score: 12, maxScore: 15 },
  ];

  it('DEF-08 soma os pontos já ponderados do exemplo do contrato', () => {
    expect(defenseScore(criteria)).toBe(86);
  });

  it('DEF-08 exige os cinco critérios distintos dentro dos limites da rubrica', () => {
    expect(() => defenseScore(criteria.slice(1))).toThrow();
    for (const patch of [{ score: 26 }, { score: -1 }, { score: 1.5 }, { maxScore: 40 },
      { id: 'DECISION_JUSTIFICATION' as const }]) {
      expect(() => defenseScore(criteria.map((c, i) => i === 0 ? { ...c, ...patch } : c))).toThrow();
    }
  });
});

describe('finalScore', () => {
  it('RES-01 calcula 0,2 teoria + 0,4 desafio + 0,4 defesa, arredondada', () => {
    expect(finalScore(100, 100, 100).score).toBe(100);
    expect(finalScore(65, 75, 75).score).toBe(73);
    expect(finalScore(65, 70, 70).score).toBe(69);
    expect(finalScore(60, 70, 71).score).toBe(68);
    expect(finalScore(65, 70, 72).score).toBe(70);
  });

  it('RES-02 aprova com final 70 e reprova com 69', () => {
    expect(finalScore(70, 70, 70)).toEqual({ score: 70, approved: true });
    expect(finalScore(65, 70, 70)).toEqual({ score: 69, approved: false });
  });

  it('RES-02 reprova com etapa em 59 mesmo com final alta', () => {
    expect(finalScore(59, 100, 100)).toEqual({ score: 92, approved: false });
    expect(finalScore(100, 59, 100).approved).toBe(false);
    expect(finalScore(100, 100, 59).approved).toBe(false);
    expect(finalScore(60, 100, 100).approved).toBe(true);
  });
});
