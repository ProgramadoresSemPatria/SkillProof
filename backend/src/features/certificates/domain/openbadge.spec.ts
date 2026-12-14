import { describe, expect, it } from 'vitest';
import {
  OPENBADGES_CONTEXT,
  buildAchievement,
  buildCredential,
  buildProfile,
  identityHash,
  trackFromSlug,
} from './openbadge';
import type { CertificatePayload } from './payload';

const urls = { publicApiUrl: 'https://api.skillproof.example', webUrl: 'https://skillproof.example' };

const payload: CertificatePayload = {
  code: 'SKP-7F3K-Q9DM',
  name: 'Ana Ribeiro',
  track: 'AI_ENGINEER',
  scores: { theory: 87, challenge: 78, defense: 86, final: 83 },
  issuedAt: '2026-12-12T15:44:00.000Z',
  expiresAt: '2028-12-12T15:44:00.000Z',
  repoUrl: 'https://github.com/anaribeiro/skillproof-ai-engineer-7f3k',
  finalSha: 'a3f9c21e0b7d4c1f9a2e5b8c3d6f0a1b2c3d4e5f',
};

const email = 'Ana.Ribeiro@Example.com';
const build = (salt = 'b0c4e2f19a7d3e58') => buildCredential({ payload, email, salt, urls });

describe('credencial Open Badges 3.0', () => {
  it('P3-02 é uma OpenBadgeCredential do VC Data Model 2.0, com os dois contextos na ordem da spec', () => {
    const credential = build();
    expect(credential['@context']).toEqual([
      'https://www.w3.org/ns/credentials/v2',
      'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
    ]);
    expect(OPENBADGES_CONTEXT).toEqual(credential['@context']);
    expect(credential.type).toEqual(['VerifiableCredential', 'OpenBadgeCredential']);
    expect(credential.name).toBe('Skillproof AI Engineer');
  });

  it('P3-02 validFrom é a emissão e validUntil a validade do certificado', () => {
    const credential = build();
    expect(credential.validFrom).toBe('2026-12-12T15:44:00.000Z');
    expect(credential.validUntil).toBe('2028-12-12T15:44:00.000Z');
  });

  it('P3-02 traz o achievement da trilha do certificado', () => {
    const credential = build();
    expect(credential.credentialSubject.type).toEqual(['AchievementSubject']);
    expect(credential.credentialSubject.achievement).toEqual(buildAchievement(urls, 'AI_ENGINEER'));
  });

  it('P3-02 id e credentialSubject.id são urn:uuid derivados do código, iguais em todo export', () => {
    const first = build('salt-1');
    const second = build('salt-2');
    expect(first.id).toBe('urn:uuid:e1d9e3da-62e9-5301-acfd-e77f30a953a8');
    expect(first.credentialSubject.id).toBe('urn:uuid:49250dcd-2cd5-5680-868b-24e70281be75');
    expect(second.id).toBe(first.id);
    expect(second.credentialSubject.id).toBe(first.credentialSubject.id);
    const other = buildCredential({ payload: { ...payload, code: 'SKP-0000-0001' }, email, salt: 'salt-1', urls });
    expect(other.id).not.toBe(first.id);
    expect(other.credentialSubject.id).not.toBe(first.credentialSubject.id);
  });

  it('P3-02 não tem credentialStatus (sem lista de revogação, AD-013)', () => {
    expect(build()).not.toHaveProperty('credentialStatus');
  });

  it('P3-03 o issuer é o Profile do Skillproof, com id na URL pública do emissor', () => {
    const credential = build();
    expect(credential.issuer).toEqual({
      id: 'https://api.skillproof.example/v1/openbadges/issuer',
      type: ['Profile'],
      name: 'Skillproof',
      url: 'https://skillproof.example',
    });
    expect(buildProfile(urls)).toEqual(credential.issuer);
  });

  it('P3-04 cada trilha tem um Achievement com nome, descrição, critérios e id na URL pública da trilha', () => {
    const cases = [
      ['AI_ENGINEER', 'ai-engineer', 'Skillproof AI Engineer'],
      ['FULL_STACK', 'full-stack', 'Skillproof Full Stack'],
      ['DATA_ENGINEER', 'data-engineer', 'Skillproof Data Engineer'],
    ] as const;
    for (const [track, slug, name] of cases) {
      const achievement = buildAchievement(urls, track);
      expect(achievement.id).toBe(`https://api.skillproof.example/v1/openbadges/achievements/${slug}`);
      expect(achievement.type).toEqual(['Achievement']);
      expect(achievement.name).toBe(name);
      expect(achievement.description.length).toBeGreaterThan(0);
      expect(achievement.criteria.narrative).toContain('70');
      expect(achievement.criteria.narrative).toContain('60');
      expect(trackFromSlug(slug)).toBe(track);
    }
  });

  it('P3-04 trilha que não existe não tem achievement', () => {
    expect(trackFromSlug('devops')).toBeNull();
    expect(trackFromSlug('AI_ENGINEER')).toBeNull();
    expect(trackFromSlug('constructor')).toBeNull();
  });

  it('P3-06 o identityHash segue o exemplo da spec da 1EdTech: sha256$ + SHA-256 do e-mail seguido do salt', () => {
    expect(identityHash('jjefferson18@example.com', 'FleurDeSel')).toBe(
      'sha256$658625b25ab3d75d613ca97d9a5a77f70e2192feca5557f4ad09a4d4f121f5fc',
    );
  });

  it('P3-06 o candidato aparece só como IdentityObject com hash e salt', () => {
    const salt = 'b0c4e2f19a7d3e58';
    expect(build(salt).credentialSubject.identifier).toEqual([
      { type: 'IdentityObject', hashed: true, identityHash: identityHash('ana.ribeiro@example.com', salt), identityType: 'emailAddress', salt },
    ]);
  });

  it('P3-06 o hash usa o e-mail em minúsculas: maiúsculas no cadastro não mudam o hash', () => {
    const upper = buildCredential({ payload, email: 'ANA.RIBEIRO@EXAMPLE.COM', salt: 's', urls });
    const lower = buildCredential({ payload, email: 'ana.ribeiro@example.com', salt: 's', urls });
    expect(upper.credentialSubject.identifier[0].identityHash).toBe(lower.credentialSubject.identifier[0].identityHash);
    expect(lower.credentialSubject.identifier[0].identityHash).toBe(identityHash('ana.ribeiro@example.com', 's'));
  });

  it('P3-06 nenhum campo da credencial contém o e-mail nem o nome do candidato', () => {
    const json = JSON.stringify(build()).toLowerCase();
    expect(json).not.toContain(email.toLowerCase());
    expect(json).not.toContain('ana.ribeiro');
    expect(json).not.toContain('ana ribeiro');
  });

  it('P3-06 a evidência aponta para a verificação pública do certificado', () => {
    expect(build().evidence).toEqual([
      { id: 'https://skillproof.example/verify/SKP-7F3K-Q9DM', type: ['Evidence'], name: 'Verificação pública do certificado' },
    ]);
  });
});
