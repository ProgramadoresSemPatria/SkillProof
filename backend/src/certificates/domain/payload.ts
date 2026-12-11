import type { Json } from './signing';

export const CERTIFICATE_VALIDITY_YEARS = 2;

export interface CertificateFacts {
  code: string;
  name: string;
  track: string;
  scores: { theory: number; challenge: number; defense: number; final: number };
  issuedAt: Date;
  repoUrl: string;
  finalSha: string;
}

/** Validade de 2 anos a partir da emissão (CERT-01). */
export function expiryOf(issuedAt: Date): Date {
  const expiresAt = new Date(issuedAt);
  expiresAt.setUTCFullYear(expiresAt.getUTCFullYear() + CERTIFICATE_VALIDITY_YEARS);
  return expiresAt;
}

/** Payload que a assinatura cobre (CERT-02): código, nome, trilha, notas, datas, repositório e SHA final. */
export function buildPayload(facts: CertificateFacts): Record<string, Json> {
  return {
    code: facts.code,
    name: facts.name,
    track: facts.track,
    scores: { ...facts.scores },
    issuedAt: facts.issuedAt.toISOString(),
    expiresAt: expiryOf(facts.issuedAt).toISOString(),
    repoUrl: facts.repoUrl,
    finalSha: facts.finalSha,
  };
}
