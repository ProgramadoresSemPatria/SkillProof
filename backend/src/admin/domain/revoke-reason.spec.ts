import { describe, expect, it } from 'vitest';
import { parseRevokeReason } from './revoke-reason';

const invalid = { ok: false, fields: [{ field: 'reason', code: 'INVALID_REASON' }] };

describe('ADM-03 motivo da revogação', () => {
  it('ADM-03 aceita um motivo de 3 a 500 caracteres', () => {
    expect(parseRevokeReason({ reason: 'abc' })).toEqual({ ok: true, reason: 'abc' });
    expect(parseRevokeReason({ reason: 'a'.repeat(500) })).toEqual({ ok: true, reason: 'a'.repeat(500) });
  });

  it('ADM-03 tira os espaços das pontas antes de medir e de guardar', () => {
    expect(parseRevokeReason({ reason: '  Fraude confirmada  ' })).toEqual({ ok: true, reason: 'Fraude confirmada' });
    expect(parseRevokeReason({ reason: '  ab  ' })).toEqual(invalid);
  });

  it('ADM-03 recusa o motivo ausente, vazio ou só com espaços', () => {
    expect(parseRevokeReason({})).toEqual(invalid);
    expect(parseRevokeReason(undefined)).toEqual(invalid);
    expect(parseRevokeReason({ reason: '' })).toEqual(invalid);
    expect(parseRevokeReason({ reason: '     ' })).toEqual(invalid);
  });

  it('ADM-03 recusa o motivo com menos de 3 ou mais de 500 caracteres', () => {
    expect(parseRevokeReason({ reason: 'ab' })).toEqual(invalid);
    expect(parseRevokeReason({ reason: 'a'.repeat(501) })).toEqual(invalid);
  });

  it('ADM-03 recusa o motivo que não é texto', () => {
    expect(parseRevokeReason({ reason: 123 })).toEqual(invalid);
    expect(parseRevokeReason({ reason: ['fraude'] })).toEqual(invalid);
    expect(parseRevokeReason('fraude')).toEqual(invalid);
    expect(parseRevokeReason(null)).toEqual(invalid);
  });
});
