import { describe, expect, it } from 'vitest';
import { buildAttemptDetail, type AttemptDetailSource } from './attempt-detail';

const NOW = new Date('2026-12-12T16:00:00Z');

function source(overrides: Partial<AttemptDetailSource> = {}): AttemptDetailSource {
  return {
    id: 'att-1',
    track: 'AI_ENGINEER',
    status: 'APPROVED',
    pausedFrom: null,
    createdAt: new Date('2026-12-12T13:58:00Z'),
    updatedAt: new Date('2026-12-12T15:44:00Z'),
    endedAt: new Date('2026-12-12T15:44:00Z'),
    theoryTries: 1,
    challengeTries: 1,
    defenseTries: 1,
    theoryScore: 87,
    challengeScore: 78,
    defenseScore: 86,
    finalScore: 83,
    llmCostUsdMicros: 24000,
    user: { id: 'u-1', name: 'Ana Ribeiro', email: 'ana@example.com', cooldownUntil: null },
    certificate: null,
    challengeRuns: [],
    signals: [],
    alerts: [],
    timeline: [],
    ...overrides,
  };
}

const signal = (id: string, kind: AttemptDetailSource['signals'][number]['kind'], stage: 'THEORY' | 'CHALLENGE' | 'DEFENSE', at: string, detail: Record<string, unknown> | null = null) => ({
  id,
  kind,
  stage,
  occurredAt: new Date(at),
  detail,
});

describe('ADM-02 detalhe da tentativa para o admin', () => {
  it('ADM-02 traz etapas, tentativas, notas, custo e datas da tentativa', () => {
    const detail = buildAttemptDetail(source(), NOW);

    expect(detail).toMatchObject({
      id: 'att-1',
      user: { id: 'u-1', name: 'Ana Ribeiro', email: 'ana@example.com', cooldownUntil: null },
      track: 'AI_ENGINEER',
      status: 'APPROVED',
      pausedFrom: null,
      createdAt: '2026-12-12T13:58:00.000Z',
      updatedAt: '2026-12-12T15:44:00.000Z',
      endedAt: '2026-12-12T15:44:00.000Z',
      stageTries: { theory: 1, challenge: 1, defense: 1 },
      scores: { theory: 87, challenge: 78, defense: 86, final: 83 },
      llmCostUsdMicros: 24000,
    });
  });

  it('ADM-02 tentativa em andamento mantém notas, fim e certificado nulos', () => {
    const detail = buildAttemptDetail(
      source({ status: 'THEORY', endedAt: null, theoryScore: null, challengeScore: null, defenseScore: null, finalScore: null, theoryTries: 1, challengeTries: 0, defenseTries: 0 }),
      NOW,
    );
    expect(detail.scores).toEqual({ theory: null, challenge: null, defense: null, final: null });
    expect(detail.endedAt).toBeNull();
    expect(detail.certificate).toBeNull();
    expect(detail.repoUrl).toBeNull();
    expect(detail.signals).toEqual({ summary: [], items: [] });
    expect(detail.alerts).toEqual([]);
    expect(detail.timeline).toEqual([]);
  });

  it('ADM-02 usa o repositório da última tentativa do desafio que tem um', () => {
    const detail = buildAttemptDetail(
      source({
        challengeRuns: [
          { tryNumber: 1, repoUrl: 'https://github.com/ana/primeiro' },
          { tryNumber: 2, repoUrl: 'https://github.com/ana/segundo' },
          { tryNumber: 3, repoUrl: null },
        ],
      }),
      NOW,
    );
    expect(detail.repoUrl).toBe('https://github.com/ana/segundo');
  });

  it('ADM-02 o certificado emitido aparece com código, status e dados da revogação', () => {
    const issued = { code: 'SKP-7F3K-Q9DM', issuedAt: new Date('2026-12-12T15:44:00Z'), expiresAt: new Date('2028-12-12T15:44:00Z'), revokedAt: null, revokeReason: null };

    expect(buildAttemptDetail(source({ certificate: issued }), NOW).certificate).toEqual({ code: 'SKP-7F3K-Q9DM', status: 'VALID', revokedAt: null, revokeReason: null });

    const revoked = { ...issued, revokedAt: new Date('2026-12-13T10:00:00Z'), revokeReason: 'Fraude confirmada' };
    expect(buildAttemptDetail(source({ certificate: revoked }), NOW).certificate).toEqual({
      code: 'SKP-7F3K-Q9DM',
      status: 'REVOKED',
      revokedAt: '2026-12-13T10:00:00.000Z',
      revokeReason: 'Fraude confirmada',
    });
  });

  it('ADM-02 certificado vencido aparece como EXPIRED, e revogado vence o vencido', () => {
    const expiredAt = new Date('2026-12-12T15:59:59Z');
    const base = { code: 'SKP-7F3K-Q9DM', issuedAt: new Date('2024-12-12T15:44:00Z'), expiresAt: expiredAt, revokedAt: null, revokeReason: null };

    expect(buildAttemptDetail(source({ certificate: base }), NOW).certificate?.status).toBe('EXPIRED');
    expect(buildAttemptDetail(source({ certificate: { ...base, revokedAt: new Date('2025-01-01T00:00:00Z'), revokeReason: 'x' } }), NOW).certificate?.status).toBe('REVOKED');
  });

  it('INT-04 resume os sinais por tipo e etapa, com contagem e as questões ou perguntas em que ocorreram', () => {
    const detail = buildAttemptDetail(
      source({
        signals: [
          signal('s1', 'TAB_SWITCH', 'THEORY', '2026-12-12T14:05:10Z', { questionIndex: 9 }),
          signal('s2', 'TAB_SWITCH', 'THEORY', '2026-12-12T14:02:00Z', { questionIndex: 4 }),
          signal('s3', 'TAB_SWITCH', 'THEORY', '2026-12-12T14:22:05Z', { questionIndex: 9 }),
          signal('s4', 'PASTE_ATTEMPT', 'DEFENSE', '2026-12-12T15:38:20Z', { turnIndex: 5 }),
          signal('s5', 'PASTE_ATTEMPT', 'DEFENSE', '2026-12-12T15:40:50Z', { turnIndex: 2 }),
        ],
      }),
      NOW,
    );

    expect(detail.signals.summary).toEqual([
      { kind: 'TAB_SWITCH', stage: 'THEORY', count: 3, refs: [4, 9] },
      { kind: 'PASTE_ATTEMPT', stage: 'DEFENSE', count: 2, refs: [2, 5] },
    ]);
  });

  it('INT-04 o mesmo tipo em etapas diferentes vira linhas separadas', () => {
    const detail = buildAttemptDetail(
      source({
        signals: [
          signal('s1', 'WINDOW_BLUR', 'DEFENSE', '2026-12-12T15:00:00Z', { turnIndex: 1 }),
          signal('s2', 'WINDOW_BLUR', 'THEORY', '2026-12-12T14:00:00Z', { questionIndex: 3 }),
        ],
      }),
      NOW,
    );
    expect(detail.signals.summary).toEqual([
      { kind: 'WINDOW_BLUR', stage: 'THEORY', count: 1, refs: [3] },
      { kind: 'WINDOW_BLUR', stage: 'DEFENSE', count: 1, refs: [1] },
    ]);
  });

  it('INT-04 commit concentrado leva o percentual no resumo e não tem referências', () => {
    const detail = buildAttemptDetail(
      source({ signals: [signal('s1', 'CONCENTRATED_COMMIT', 'CHALLENGE', '2026-12-12T15:34:00Z', { commitSharePercent: 84 })] }),
      NOW,
    );
    expect(detail.signals.summary).toEqual([{ kind: 'CONCENTRATED_COMMIT', stage: 'CHALLENGE', count: 1, refs: [], detail: { commitSharePercent: 84 } }]);
  });

  it('INT-04 lista cada sinal do mais antigo ao mais novo, com o detalhe que foi gravado', () => {
    const detail = buildAttemptDetail(
      source({
        signals: [
          signal('late', 'PASTE_ATTEMPT', 'DEFENSE', '2026-12-12T15:38:20Z', { turnIndex: 2 }),
          signal('early', 'TAB_SWITCH', 'THEORY', '2026-12-12T14:05:10Z', { questionIndex: 4 }),
          signal('bare', 'COPY_ATTEMPT', 'THEORY', '2026-12-12T14:30:00Z'),
        ],
      }),
      NOW,
    );
    expect(detail.signals.items).toEqual([
      { id: 'early', kind: 'TAB_SWITCH', stage: 'THEORY', occurredAt: '2026-12-12T14:05:10.000Z', detail: { questionIndex: 4 } },
      { id: 'bare', kind: 'COPY_ATTEMPT', stage: 'THEORY', occurredAt: '2026-12-12T14:30:00.000Z' },
      { id: 'late', kind: 'PASTE_ATTEMPT', stage: 'DEFENSE', occurredAt: '2026-12-12T15:38:20.000Z', detail: { turnIndex: 2 } },
    ]);
  });

  it('ADM-02 alertas e linha do tempo saem em ordem cronológica, com o alerta resolvido e o em aberto', () => {
    const detail = buildAttemptDetail(
      source({
        alerts: [
          { id: 'a2', kind: 'COST_CEILING', message: 'Teto de custo', createdAt: new Date('2026-12-12T15:50:00Z'), resolvedAt: null },
          { id: 'a1', kind: 'AI_UNAVAILABLE', message: 'IA sem resposta', createdAt: new Date('2026-12-12T15:36:00Z'), resolvedAt: new Date('2026-12-12T15:39:00Z') },
        ],
        timeline: [
          { kind: 'CERT_ISSUED', at: new Date('2026-12-12T15:44:00Z'), data: null },
          { kind: 'ATTEMPT_STARTED', at: new Date('2026-12-12T13:58:00Z'), data: { track: 'AI_ENGINEER' } },
        ],
      }),
      NOW,
    );

    expect(detail.alerts).toEqual([
      { id: 'a1', kind: 'AI_UNAVAILABLE', message: 'IA sem resposta', createdAt: '2026-12-12T15:36:00.000Z', resolvedAt: '2026-12-12T15:39:00.000Z' },
      { id: 'a2', kind: 'COST_CEILING', message: 'Teto de custo', createdAt: '2026-12-12T15:50:00.000Z', resolvedAt: null },
    ]);
    expect(detail.timeline).toEqual([
      { kind: 'ATTEMPT_STARTED', at: '2026-12-12T13:58:00.000Z', data: { track: 'AI_ENGINEER' } },
      { kind: 'CERT_ISSUED', at: '2026-12-12T15:44:00.000Z', data: null },
    ]);
  });
});
