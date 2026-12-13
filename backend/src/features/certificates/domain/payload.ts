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

/** Payload como guardado no certificado, já lido de volta do JSON. */
export interface CertificatePayload extends Omit<CertificateFacts, 'issuedAt'> {
  issuedAt: string;
  expiresAt: string;
}

/** Link da página pública de verificação, o mesmo do QR code do PDF (CERT-04). */
export const verifyUrl = (webOrigin: string, code: string) => `${webOrigin}/verify/${code}`;

/** Lê `Certificate.payload` do banco; um payload fora do formato é erro, não dado a exibir. */
export function readPayload(value: unknown): CertificatePayload {
  const p = value as Partial<CertificatePayload> | null;
  const text = (v: unknown) => typeof v === 'string' && v.length > 0;
  const scores = p?.scores as Record<string, unknown> | undefined;
  const valid =
    p && [p.code, p.name, p.track, p.issuedAt, p.expiresAt, p.repoUrl, p.finalSha].every(text) &&
    ['theory', 'challenge', 'defense', 'final'].every((k) => Number.isInteger(scores?.[k]));
  if (!valid) throw new Error('Payload do certificado fora do formato');
  return p as CertificatePayload;
}
