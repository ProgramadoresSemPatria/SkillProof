import type { Schemas } from '@/lib/api/client';

type MyCertificate = Schemas['MyCertificate'];

/** O Skillproof não tem página de empresa no LinkedIn: o emissor vai por nome, sem `organizationId` (SHARE-01). */
const LINKEDIN_ISSUER = 'Skillproof';

const ADD_TO_PROFILE_URL = 'https://www.linkedin.com/profile/add';

/** Nome da certificação no perfil: o emissor e a trilha já traduzida, como "Skillproof AI Engineer". */
export function linkedInCertificationName(trackLabel: string): string {
  return `${LINKEDIN_ISSUER} ${trackLabel}`;
}

/**
 * Formulário "adicionar certificação" do LinkedIn com os dados do certificado na URL. São os parâmetros
 * do formato antigo do "Add to Profile": a ajuda do LinkedIn diz que ele não preenche mais o formulário,
 * mas o teste manual de 2026-12-13 preencheu todos os campos (SHARE-01). Meses de 1 a 12, em UTC.
 */
export function linkedInAddToProfileUrl(certificate: MyCertificate, certificationName: string): string {
  const issued = new Date(certificate.issuedAt);
  const expires = new Date(certificate.expiresAt);
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: certificationName,
    organizationName: LINKEDIN_ISSUER,
    issueYear: String(issued.getUTCFullYear()),
    issueMonth: String(issued.getUTCMonth() + 1),
    expirationYear: String(expires.getUTCFullYear()),
    expirationMonth: String(expires.getUTCMonth() + 1),
    certUrl: certificate.verifyUrl,
    certId: certificate.code,
  });
  return `${ADD_TO_PROFILE_URL}?${params.toString()}`;
}
