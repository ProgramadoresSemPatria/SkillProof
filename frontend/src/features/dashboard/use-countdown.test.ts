import { describe, expect, it } from 'vitest';
import { formatClock } from '@/features/landing/facts';
import { UNLIMITED_SECONDS } from '@/lib/unlimited';
import { formatCountdown } from './use-countdown';

describe('contagem regressiva', () => {
  it('mostra mm:ss, e h:mm:ss a partir de uma hora', () => {
    expect(formatCountdown(65)).toBe('01:05');
    expect(formatCountdown(3600)).toBe('1:00:00');
    expect(formatClock(65)).toBe('01:05');
  });

  it('DEMO-01 o prazo sem limite do demo (1 ano) aparece como ∞, não como 8760 horas', () => {
    const year = 365 * 24 * 3600;
    expect(formatCountdown(year)).toBe('∞');
    expect(formatClock(year * 0.7)).toBe('∞');
    expect(formatCountdown(UNLIMITED_SECONDS - 1)).not.toBe('∞');
  });
});
