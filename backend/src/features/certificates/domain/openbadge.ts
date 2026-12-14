import { createHash } from 'node:crypto';
import { APPROVAL_MARK, PASS_MARK } from '../../results/domain/scores';
import { type CertificatePayload, verifyUrl } from './payload';
import { trackName } from './pdf-text';

/**
 * Open Badges 3.0 da 1EdTech sobre o VC Data Model 2.0 (P3-02..06, AD-013, AD-017). Funções puras: a credencial
 * é montada na hora a partir do certificado guardado, sem tabela própria.
 */

export const OPENBADGES_CONTEXT = [
  'https://www.w3.org/ns/credentials/v2',
  'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
] as const;

export type OpenBadgeTrack = 'AI_ENGINEER' | 'FULL_STACK' | 'DATA_ENGINEER';

/** Trilha como aparece na URL do achievement. */
const TRACK_SLUGS: Record<OpenBadgeTrack, string> = {
  AI_ENGINEER: 'ai-engineer',
  FULL_STACK: 'full-stack',
  DATA_ENGINEER: 'data-engineer',
};

const TRACK_DESCRIPTIONS: Record<OpenBadgeTrack, string> = {
  AI_ENGINEER:
    'Certificação Skillproof de AI Engineer: teoria, code challenge num repositório do próprio GitHub e defesa técnica oral com IA sobre o código entregue.',
  FULL_STACK:
    'Certificação Skillproof de Full Stack: teoria, code challenge num repositório do próprio GitHub e defesa técnica oral com IA sobre o código entregue.',
  DATA_ENGINEER:
    'Certificação Skillproof de Data Engineer: teoria, code challenge num repositório do próprio GitHub e defesa técnica oral com IA sobre o código entregue.',
};

const CRITERIA = `Aprovação nas três etapas da certificação: teoria, code challenge (nota dos testes do GitHub Actions e revisão do código pela IA) e defesa técnica oral com IA. Cada etapa exige nota mínima de ${PASS_MARK}, e a nota final, mínima de ${APPROVAL_MARK}.`;

export interface OpenBadgeUrls {
  /** `PUBLIC_API_URL`, sem barra no fim. */
  publicApiUrl: string;
  /** Origem do web (`FRONTEND_ORIGIN`). */
  webUrl: string;
}

export interface OpenBadgeProfile {
  id: string;
  type: ['Profile'];
  name: string;
  url: string;
}

export interface OpenBadgeAchievement {
  id: string;
  type: ['Achievement'];
  name: string;
  description: string;
  criteria: { narrative: string };
}

export interface OpenBadgeIdentityObject {
  type: 'IdentityObject';
  hashed: true;
  identityHash: string;
  identityType: 'emailAddress';
  salt: string;
}

export interface OpenBadgeCredential {
  '@context': typeof OPENBADGES_CONTEXT;
  id: string;
  type: ['VerifiableCredential', 'OpenBadgeCredential'];
  name: string;
  issuer: OpenBadgeProfile;
  validFrom: string;
  validUntil: string;
  credentialSubject: {
    id: string;
    type: ['AchievementSubject'];
    identifier: [OpenBadgeIdentityObject];
    achievement: OpenBadgeAchievement;
  };
  evidence: [{ id: string; type: ['Evidence']; name: string }];
}

export const issuerUrl = (urls: OpenBadgeUrls) => `${urls.publicApiUrl}/v1/openbadges/issuer`;

export const achievementUrl = (urls: OpenBadgeUrls, track: OpenBadgeTrack) =>
  `${urls.publicApiUrl}/v1/openbadges/achievements/${TRACK_SLUGS[track]}`;

/** Trilha da URL do achievement; `null` para uma que não existe (a rota responde 404). */
export function trackFromSlug(slug: string): OpenBadgeTrack | null {
  const found = Object.entries(TRACK_SLUGS).find(([, value]) => value === slug);
  return found ? (found[0] as OpenBadgeTrack) : null;
}

export function buildProfile(urls: OpenBadgeUrls): OpenBadgeProfile {
  return { id: issuerUrl(urls), type: ['Profile'], name: 'Skillproof', url: urls.webUrl };
}

export function buildAchievement(urls: OpenBadgeUrls, track: OpenBadgeTrack): OpenBadgeAchievement {
  return {
    id: achievementUrl(urls, track),
    type: ['Achievement'],
    name: `Skillproof ${trackName(track)}`,
    description: TRACK_DESCRIPTIONS[track],
    criteria: { narrative: CRITERIA },
  };
}

/** `sha256$` + SHA-256 em hex do e-mail seguido do salt, sem separador (exemplo do guia da 1EdTech). */
export const identityHash = (email: string, salt: string) =>
  `sha256$${createHash('sha256').update(email + salt, 'utf8').digest('hex')}`;

/** Namespace URL da RFC 4122 (6ba7b811-9dad-11d1-80b4-00c04fd430c8). */
const NAMESPACE_URL = Buffer.from('6ba7b8119dad11d180b400c04fd430c8', 'hex');

/** UUIDv5 (RFC 4122 §4.3) como `urn:uuid:`: o mesmo nome sempre dá o mesmo id. */
function urnUuidV5(name: string): string {
  const hash = createHash('sha1').update(NAMESPACE_URL).update(name, 'utf8').digest();
  hash[6] = (hash[6]! & 0x0f) | 0x50;
  hash[8] = (hash[8]! & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString('hex');
  return `urn:uuid:${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export interface CredentialInput {
  /** Payload assinado do certificado (já conferido). */
  payload: CertificatePayload;
  email: string;
  salt: string;
  urls: OpenBadgeUrls;
}

/**
 * Certificado → `OpenBadgeCredential`, sem `credentialStatus` (AD-013) e sem o e-mail em texto (P3-06). O hash usa o
 * e-mail em minúsculas: o cadastro o guarda como foi digitado, e quem confere digita em minúsculas.
 */
export function buildCredential({ payload, email, salt, urls }: CredentialInput): OpenBadgeCredential {
  const track = payload.track as OpenBadgeTrack;
  if (!Object.hasOwn(TRACK_SLUGS, track)) throw new Error(`Trilha sem achievement: ${payload.track}`);
  const achievement = buildAchievement(urls, track);
  return {
    '@context': OPENBADGES_CONTEXT,
    id: urnUuidV5(`skillproof:openbadges:credential:${payload.code}`),
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    name: achievement.name,
    issuer: buildProfile(urls),
    validFrom: payload.issuedAt,
    validUntil: payload.expiresAt,
    credentialSubject: {
      id: urnUuidV5(`skillproof:openbadges:subject:${payload.code}`),
      type: ['AchievementSubject'],
      identifier: [{ type: 'IdentityObject', hashed: true, identityHash: identityHash(email.toLowerCase(), salt), identityType: 'emailAddress', salt }],
      achievement,
    },
    evidence: [{ id: verifyUrl(urls.webUrl, payload.code), type: ['Evidence'], name: 'Verificação pública do certificado' }],
  };
}
