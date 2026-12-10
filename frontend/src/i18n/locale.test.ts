import { describe, expect, it } from 'vitest';
import { resolveLocale } from './locale';

describe('resolveLocale', () => {
  it('I18N-01 navegador pt-BR resolve para pt', () => {
    expect(resolveLocale('pt-BR,pt;q=0.9,en;q=0.8')).toBe('pt');
  });

  it('I18N-01 navegador pt (sem região) resolve para pt', () => {
    expect(resolveLocale('pt')).toBe('pt');
  });

  it('I18N-01 vale o idioma preferido pelo peso q, não a ordem', () => {
    expect(resolveLocale('en;q=0.5,pt-PT;q=0.9')).toBe('pt');
  });

  it('I18N-02 navegador en-US resolve para en', () => {
    expect(resolveLocale('en-US,en;q=0.9')).toBe('en');
  });

  it('I18N-02 navegador es resolve para en', () => {
    expect(resolveLocale('es')).toBe('en');
  });

  it('I18N-02 português só como segunda opção resolve para en', () => {
    expect(resolveLocale('en-US,pt-BR;q=0.9')).toBe('en');
  });

  it('I18N-02 sem Accept-Language resolve para en', () => {
    expect(resolveLocale(null)).toBe('en');
    expect(resolveLocale('')).toBe('en');
  });
});
