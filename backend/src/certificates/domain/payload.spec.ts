import { describe, expect, it } from 'vitest';
import { buildPayload, expiryOf } from './payload';

const facts = {
  code: 'SKP-7F3K-Q9DM',
  name: 'Ana Ribeiro',
  track: 'AI_ENGINEER',
  scores: { theory: 87, challenge: 78, defense: 86, final: 83 },
  issuedAt: new Date('2026-12-12T15:44:00Z'),
  repoUrl: 'https://github.com/anaribeiro/skillproof-ai-engineer-7f3k',
  finalSha: 'a3f9c21e0b7d4c1f9a2e5b8c3d6f0a1b2c3d4e5f',
};

describe('payload do certificado', () => {
  it('CERT-01 vale por 2 anos a partir da emissão', () => {
    expect(expiryOf(new Date('2026-12-12T15:44:00Z')).toISOString()).toBe('2028-12-12T15:44:00.000Z');
  });

  it('CERT-02 o payload traz código, nome, trilha, notas, datas, repositório e SHA final', () => {
    expect(buildPayload(facts)).toEqual({
      code: 'SKP-7F3K-Q9DM',
      name: 'Ana Ribeiro',
      track: 'AI_ENGINEER',
      scores: { theory: 87, challenge: 78, defense: 86, final: 83 },
      issuedAt: '2026-12-12T15:44:00.000Z',
      expiresAt: '2028-12-12T15:44:00.000Z',
      repoUrl: 'https://github.com/anaribeiro/skillproof-ai-engineer-7f3k',
      finalSha: 'a3f9c21e0b7d4c1f9a2e5b8c3d6f0a1b2c3d4e5f',
    });
  });
});
