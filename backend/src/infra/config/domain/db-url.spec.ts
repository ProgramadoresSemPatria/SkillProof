import { describe, expect, it } from 'vitest';
import { isSameDatabaseTarget } from './db-url';

describe('isSameDatabaseTarget', () => {
  it('ISSUE-65 identifica o mesmo destino com localhost e 127.0.0.1', () => {
    expect(
      isSameDatabaseTarget(
        'postgresql://skillproof:skillproof@localhost:5432/skillproof_dev',
        'postgresql://skillproof:skillproof@127.0.0.1:5432/skillproof_dev',
      ),
    ).toBe(true);
  });

  it('ISSUE-65 identifica o mesmo destino quando a porta padrão é omitida', () => {
    expect(
      isSameDatabaseTarget(
        'postgresql://skillproof:skillproof@localhost/skillproof_dev',
        'postgresql://skillproof:skillproof@localhost:5432/skillproof_dev',
      ),
    ).toBe(true);
  });

  it('ISSUE-65 distingue destinos com porta diferente', () => {
    expect(
      isSameDatabaseTarget(
        'postgresql://skillproof:skillproof@localhost:5432/skillproof_dev',
        'postgresql://skillproof:skillproof@localhost:5433/skillproof_e2e',
      ),
    ).toBe(false);
  });

  it('ISSUE-65 distingue destinos com nome de banco diferente', () => {
    expect(
      isSameDatabaseTarget(
        'postgresql://skillproof:skillproof@localhost:5432/skillproof_dev',
        'postgresql://skillproof:skillproof@localhost:5432/skillproof_e2e',
      ),
    ).toBe(false);
  });

  it('ISSUE-65 lança ao receber uma URL inválida, para abortar a suíte em vez de prosseguir', () => {
    expect(() => isSameDatabaseTarget('postgresql://skillproof:skillproof@localhost:5432/skillproof_dev', 'nao-e-uma-url')).toThrow();
  });
});
