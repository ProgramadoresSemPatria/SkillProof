import { describe, expect, it } from 'vitest';
import { certificateStatus } from './status';

const NOW = new Date('2027-01-01T00:00:00Z');
const FUTURE = new Date('2028-12-12T15:44:00Z');
const PAST = new Date('2026-12-12T15:44:00Z');
const REVOKED_AT = new Date('2026-12-20T10:00:00Z');

describe('certificateStatus', () => {
  it('VER-01 dentro da validade, sem revogação e com assinatura conferida é VALID', () => {
    expect(certificateStatus({ expiresAt: FUTURE, revokedAt: null }, true, NOW)).toBe('VALID');
  });

  it('VER-03 assinatura que não confere é INVALID_SIGNATURE no lugar de VALID', () => {
    expect(certificateStatus({ expiresAt: FUTURE, revokedAt: null }, false, NOW)).toBe('INVALID_SIGNATURE');
  });

  it('VER-12 depois da data de validade é EXPIRED', () => {
    expect(certificateStatus({ expiresAt: PAST, revokedAt: null }, true, NOW)).toBe('EXPIRED');
  });

  it('VER-12 no instante exato da validade já é EXPIRED', () => {
    expect(certificateStatus({ expiresAt: NOW, revokedAt: null }, true, NOW)).toBe('EXPIRED');
  });

  it('ADM-03 certificado revogado é REVOKED', () => {
    expect(certificateStatus({ expiresAt: FUTURE, revokedAt: REVOKED_AT }, true, NOW)).toBe('REVOKED');
  });

  it('ADM-03 revogado vence expirado', () => {
    expect(certificateStatus({ expiresAt: PAST, revokedAt: REVOKED_AT }, true, NOW)).toBe('REVOKED');
  });

  it('VER-03 assinatura inválida vence revogado e expirado', () => {
    expect(certificateStatus({ expiresAt: PAST, revokedAt: REVOKED_AT }, false, NOW)).toBe('INVALID_SIGNATURE');
  });
});
