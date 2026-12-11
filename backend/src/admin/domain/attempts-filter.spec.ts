import { describe, expect, it } from 'vitest';
import { parseAttemptsFilter } from './attempts-filter';

describe('ADM-01 filtros da lista de tentativas do admin', () => {
  it('ADM-01 sem parâmetros usa página 1, 20 por página e nenhum filtro', () => {
    expect(parseAttemptsFilter({})).toEqual({
      ok: true,
      value: { tracks: undefined, statuses: undefined, hasSignals: undefined, page: 1, pageSize: 20 },
    });
  });

  it('ADM-01 aceita uma trilha ou várias, e repetir a mesma não duplica', () => {
    expect(parseAttemptsFilter({ track: 'FULL_STACK' })).toMatchObject({ ok: true, value: { tracks: ['FULL_STACK'] } });
    expect(parseAttemptsFilter({ track: ['FULL_STACK', 'AI_ENGINEER', 'FULL_STACK'] })).toMatchObject({
      ok: true,
      value: { tracks: ['FULL_STACK', 'AI_ENGINEER'] },
    });
  });

  it('ADM-01 o grupo IN_PROGRESS expande para os cinco status em andamento', () => {
    expect(parseAttemptsFilter({ status: 'IN_PROGRESS' })).toMatchObject({
      ok: true,
      value: { statuses: ['THEORY', 'CHALLENGE', 'ANALYZING', 'DEFENSE', 'EVALUATING'] },
    });
  });

  it('ADM-01 combina grupos de status sem repetir', () => {
    expect(parseAttemptsFilter({ status: ['PAUSED', 'FAILED', 'PAUSED'] })).toMatchObject({
      ok: true,
      value: { statuses: ['PAUSED', 'FAILED'] },
    });
  });

  it('ADM-01 hasSignals aceita true e false', () => {
    expect(parseAttemptsFilter({ hasSignals: 'true' })).toMatchObject({ ok: true, value: { hasSignals: true } });
    expect(parseAttemptsFilter({ hasSignals: 'false' })).toMatchObject({ ok: true, value: { hasSignals: false } });
  });

  it('ADM-01 recusa valor fora do contrato apontando o campo', () => {
    expect(parseAttemptsFilter({ track: 'DESIGNER' })).toEqual({ ok: false, fields: [{ field: 'track', code: 'INVALID_ENUM' }] });
    expect(parseAttemptsFilter({ status: 'THEORY' })).toEqual({ ok: false, fields: [{ field: 'status', code: 'INVALID_ENUM' }] });
    expect(parseAttemptsFilter({ hasSignals: 'talvez' })).toEqual({ ok: false, fields: [{ field: 'hasSignals', code: 'INVALID_BOOLEAN' }] });
  });

  it('ADM-01 recusa como enum inválido os nomes herdados de Object, em vez de estourar', () => {
    for (const name of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
      expect(parseAttemptsFilter({ status: name })).toEqual({ ok: false, fields: [{ field: 'status', code: 'INVALID_ENUM' }] });
      expect(parseAttemptsFilter({ track: name })).toEqual({ ok: false, fields: [{ field: 'track', code: 'INVALID_ENUM' }] });
    }
  });

  it('ADM-01 recusa página e tamanho fora dos limites do contrato (page >= 1, pageSize de 1 a 100)', () => {
    expect(parseAttemptsFilter({ page: '0' })).toEqual({ ok: false, fields: [{ field: 'page', code: 'OUT_OF_RANGE' }] });
    expect(parseAttemptsFilter({ page: '1.5' })).toEqual({ ok: false, fields: [{ field: 'page', code: 'OUT_OF_RANGE' }] });
    expect(parseAttemptsFilter({ page: 'abc' })).toEqual({ ok: false, fields: [{ field: 'page', code: 'OUT_OF_RANGE' }] });
    expect(parseAttemptsFilter({ pageSize: '0' })).toEqual({ ok: false, fields: [{ field: 'pageSize', code: 'OUT_OF_RANGE' }] });
    expect(parseAttemptsFilter({ pageSize: '101' })).toEqual({ ok: false, fields: [{ field: 'pageSize', code: 'OUT_OF_RANGE' }] });
    expect(parseAttemptsFilter({ page: '3', pageSize: '100' })).toMatchObject({ ok: true, value: { page: 3, pageSize: 100 } });
  });

  it('ADM-01 junta todos os campos inválidos numa resposta só', () => {
    const result = parseAttemptsFilter({ track: 'X', pageSize: '500' });
    expect(result).toEqual({
      ok: false,
      fields: [
        { field: 'track', code: 'INVALID_ENUM' },
        { field: 'pageSize', code: 'OUT_OF_RANGE' },
      ],
    });
  });
});
