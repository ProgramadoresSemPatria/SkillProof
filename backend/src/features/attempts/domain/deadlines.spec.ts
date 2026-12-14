import { describe, expect, it } from 'vitest';
import { freezeDeadlines, resumeDeadlines } from './deadlines';

const at = (iso: string) => new Date(iso);

describe('deadlines', () => {
  it('ATT-10 retoma o prazo com exatamente o tempo que faltava', () => {
    const frozen = freezeDeadlines(
      [{ name: 'challenge', at: at('2026-01-01T10:00:00Z') }],
      at('2026-01-01T09:20:00Z'),
    );
    expect(frozen).toEqual([{ name: 'challenge', remainingMs: 40 * 60_000 }]);
    expect(resumeDeadlines(frozen, at('2026-01-02T08:00:00Z'))).toEqual([
      { name: 'challenge', at: at('2026-01-02T08:40:00Z') },
    ]);
  });

  it('ATT-10 prazo já vencido não volta a ganhar tempo', () => {
    const frozen = freezeDeadlines(
      [{ name: 'challenge', at: at('2026-01-01T10:00:00Z') }],
      at('2026-01-01T10:05:00Z'),
    );
    expect(frozen[0]?.remainingMs).toBe(0);
    expect(resumeDeadlines(frozen, at('2026-01-02T08:00:00Z'))[0]?.at).toEqual(
      at('2026-01-02T08:00:00Z'),
    );
  });

  it('ATT-10 congela cada prazo ativo separadamente', () => {
    const frozen = freezeDeadlines(
      [
        { name: 'a', at: at('2026-01-01T10:00:10Z') },
        { name: 'b', at: at('2026-01-01T10:01:00Z') },
      ],
      at('2026-01-01T10:00:00Z'),
    );
    expect(frozen.map((f) => f.remainingMs)).toEqual([10_000, 60_000]);
  });
});
