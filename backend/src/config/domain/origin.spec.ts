import { describe, expect, it } from 'vitest';
import { parseOrigin } from './origin';

describe('parseOrigin', () => {
  it('aceita uma origem http/https simples', () => {
    expect(parseOrigin('http://localhost:3000')).toBe('http://localhost:3000');
    expect(parseOrigin('https://app.skillproof.com')).toBe('https://app.skillproof.com');
  });

  it('normaliza a porta implícita do esquema', () => {
    expect(parseOrigin('http://example.com:80')).toBe('http://example.com');
    expect(parseOrigin('https://example.com:443')).toBe('https://example.com');
  });

  it('recusa path, query ou fragment', () => {
    expect(parseOrigin('http://localhost:3000/login')).toBeNull();
    expect(parseOrigin('http://localhost:3000?x=1')).toBeNull();
    expect(parseOrigin('http://localhost:3000#top')).toBeNull();
  });

  it('recusa esquema diferente de http/https e texto inválido', () => {
    expect(parseOrigin('ftp://localhost:3000')).toBeNull();
    expect(parseOrigin('não é uma url')).toBeNull();
  });
});
