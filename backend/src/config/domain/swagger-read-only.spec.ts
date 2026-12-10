import { describe, expect, it } from 'vitest';
import { swaggerSubmitMethods } from './swagger-read-only';

describe('swaggerSubmitMethods', () => {
  it('T11 produção desabilita o envio pela UI (/v1/docs só leitura)', () => {
    expect(swaggerSubmitMethods('production')).toEqual([]);
  });

  it('T11 fora de produção mantém o envio pela UI liberado', () => {
    expect(swaggerSubmitMethods('development')).toBeUndefined();
    expect(swaggerSubmitMethods('test')).toBeUndefined();
    expect(swaggerSubmitMethods(undefined)).toBeUndefined();
  });
});
