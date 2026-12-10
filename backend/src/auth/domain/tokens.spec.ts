import { describe, expect, it } from 'vitest';
import { generateRefreshToken, hashRefreshToken } from './tokens';

describe('refresh token', () => {
  it('gera tokens aleatórios diferentes a cada chamada', () => {
    expect(generateRefreshToken()).not.toBe(generateRefreshToken());
  });

  it('produz hash determinístico e nunca igual ao valor em claro', () => {
    const token = generateRefreshToken();
    const hash = hashRefreshToken(token);
    expect(hash).toBe(hashRefreshToken(token));
    expect(hash).not.toBe(token);
  });
});
