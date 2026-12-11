export type VerifiedCertificateStatus = 'VALID' | 'REVOKED' | 'EXPIRED' | 'INVALID_SIGNATURE';

export interface CertificateDates {
  expiresAt: Date;
  revokedAt: Date | null;
}

/**
 * Status exibido do certificado. Precedência (aprovada pelo time): assinatura inválida vence revogado,
 * que vence expirado, que vence válido. Um payload adulterado não merece nem o status do banco (VER-03).
 * Vence no instante da expiração: `expiresAt <= now` é Expirado (VER-12).
 */
export function certificateStatus(cert: CertificateDates, signatureValid: boolean, now: Date): VerifiedCertificateStatus {
  if (!signatureValid) return 'INVALID_SIGNATURE';
  if (cert.revokedAt) return 'REVOKED';
  if (cert.expiresAt.getTime() <= now.getTime()) return 'EXPIRED';
  return 'VALID';
}
