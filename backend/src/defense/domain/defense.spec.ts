import { describe, expect, it } from 'vitest';
import { type EvaluationResult, type SessionFacts, type StoredTurn, allTurnsClosed, defenseStatus, evaluationView, openTurn, sessionLocale, toStoredEvaluation, usedTries } from './defense';

const turn = (index: number, state: 'open' | 'answered' | 'expired', locale: 'pt' | 'en' = 'pt'): StoredTurn => ({
  index,
  question: `Pergunta ${index}`,
  anchor: { path: 'src/a.py', startLine: 1, endLine: 2 },
  answer: state === 'answered' ? 'resposta' : '',
  answeredAt: state === 'answered' ? '2026-12-12T15:37:40Z' : null,
  expired: state === 'expired',
  locale,
});

const session = (over: Partial<SessionFacts> = {}): SessionFacts => ({
  tryNumber: 1,
  startedAt: new Date('2026-12-12T15:36:00Z'),
  finishedAt: null,
  score: null,
  totalQuestions: 3,
  turns: [],
  ...over,
});

describe('defenseStatus', () => {
  it('DEF-01 antes de iniciar a 1ª janela aguarda o início, sem tentativa usada', () => {
    const s = session({ startedAt: null });
    expect(defenseStatus(s)).toBe('AWAITING_START');
    expect(usedTries(s)).toBe(0);
  });

  it('DEF-14 a 2ª janela ainda não iniciada é a refação, com 1 tentativa usada', () => {
    const s = session({ tryNumber: 2, startedAt: null });
    expect(defenseStatus(s)).toBe('RETRY_AVAILABLE');
    expect(usedTries(s)).toBe(1);
  });

  it('DEF-03 em andamento até a última pergunta fechar; depois só falta avaliar', () => {
    expect(defenseStatus(session({ turns: [turn(1, 'answered'), turn(2, 'open')] }))).toBe('IN_PROGRESS');
    const done = session({ turns: [turn(1, 'answered'), turn(2, 'expired'), turn(3, 'answered')] });
    expect(allTurnsClosed(done.turns, done.totalQuestions)).toBe(true);
    expect(defenseStatus(done)).toBe('EVALUATING');
  });

  it('DEF-11 encerrada: 60 ou mais passa; abaixo, ou sem nota (prazo de início), reprova', () => {
    expect(defenseStatus(session({ finishedAt: new Date(), score: 60 }))).toBe('PASSED');
    expect(defenseStatus(session({ finishedAt: new Date(), score: 59 }))).toBe('FAILED');
    expect(defenseStatus(session({ finishedAt: new Date(), score: null, startedAt: null }))).toBe('FAILED');
  });
});

describe('turnos', () => {
  it('DEF-13 a pergunta aberta é a única sem resposta e sem vencimento', () => {
    expect(openTurn([turn(1, 'answered'), turn(2, 'expired'), turn(3, 'open')])?.index).toBe(3);
    expect(openTurn([turn(1, 'answered')])).toBeUndefined();
  });

  it('DEF-04 o idioma da sessão é o da última pergunta, ou o da requisição antes da primeira', () => {
    expect(sessionLocale([turn(1, 'answered', 'en')], 'pt')).toBe('en');
    expect(sessionLocale([], 'en')).toBe('en');
  });
});

const evaluation = (scores: number[] = [23, 21, 17, 13, 12], total = scores.reduce((a, b) => a + b, 0)): EvaluationResult => ({
  score: total,
  turnAssessments: [{ turnIndex: 1, assessment: 'Justificou com experimento.' }],
  criteria: ['CODE_UNDERSTANDING', 'DECISION_JUSTIFICATION', 'CONCEPT_MASTERY', 'PROBLEM_IDENTIFICATION', 'IMPROVEMENT_PROPOSALS'].map((id, i) => ({
    id,
    score: scores[i]!,
    maxScore: [25, 25, 20, 15, 15][i]!,
    justification: `Justificativa ${id}`,
    quotes: [{ turnIndex: 1, text: 'trecho' }],
  })),
});

describe('toStoredEvaluation', () => {
  it('DEF-08 aceita os 5 critérios com os pesos da rubrica e a nota igual à soma', () => {
    const stored = toStoredEvaluation(evaluation());
    expect(stored.score).toBe(86);
    expect(evaluationView(stored, 'en').criteria.map((c) => c.label)).toEqual([
      'Understanding of own code',
      'Decision justification',
      'Concept mastery',
      'Problem identification',
      'Improvement proposals',
    ]);
    expect(evaluationView(stored, 'pt').criteria[0]).toMatchObject({ id: 'CODE_UNDERSTANDING', score: 23, maxScore: 25, quotes: [{ turnIndex: 1, text: 'trecho' }] });
  });

  it('DEF-08 recusa nota diferente da soma, critério acima do peso ou rubrica incompleta', () => {
    expect(() => toStoredEvaluation(evaluation([23, 21, 17, 13, 12], 90))).toThrow(/soma/);
    expect(() => toStoredEvaluation(evaluation([26, 21, 17, 13, 12]))).toThrow(/Critério inválido/);
    const partial = evaluation();
    partial.criteria.pop();
    expect(() => toStoredEvaluation(partial)).toThrow(/incompleta/);
  });
});
