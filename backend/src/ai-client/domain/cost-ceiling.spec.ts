import { describe, expect, it } from 'vitest';
import { CALL_ESTIMATE_MICROS, exceedsCostCeiling } from './cost-ceiling';

describe('exceedsCostCeiling', () => {
  const ceiling = 150_000;

  it('REV-06 deixa chamar enquanto gasto + estimativa cabem no teto', () => {
    expect(exceedsCostCeiling(0, 'review', ceiling)).toBe(false);
    expect(exceedsCostCeiling(ceiling - CALL_ESTIMATE_MICROS.question, 'question', ceiling)).toBe(false);
  });

  it('REV-06 barra a chamada que passaria do teto, mesmo com o gasto ainda abaixo dele', () => {
    expect(exceedsCostCeiling(ceiling - 1, 'evaluate', ceiling)).toBe(true);
    expect(exceedsCostCeiling(ceiling + 1, 'question', ceiling)).toBe(true);
  });
});
