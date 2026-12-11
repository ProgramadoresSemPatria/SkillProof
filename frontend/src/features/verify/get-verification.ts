import { createApiClient, type Schemas } from '@/lib/api/client';

export type Verification = Schemas['Verification'];

/** Formato do código do certificado, o mesmo `CertificateCode` do contrato (CERT-01). */
export const CERTIFICATE_CODE_PATTERN = /^SKP-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;

/**
 * Busca a verificação pública no servidor do Next (VER-01..13), repassando o
 * `Accept-Language` do navegador para a API (I18N-01, I18N-02). Devolve `null` quando
 * a API responde 404 (VER-04); qualquer outro erro sobe para a página de erro.
 * Sem cache: o status (revogado, expirado) e a assinatura são conferidos a cada acesso.
 */
export async function getVerification(code: string, acceptLanguage: string | null): Promise<Verification | null> {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) {
    throw new Error('API_URL não configurada: a verificação pública precisa da API');
  }

  const api = createApiClient({ baseUrl });
  const { data, response } = await api.GET('/v1/verify/{code}', {
    params: {
      path: { code },
      header: acceptLanguage ? { 'Accept-Language': acceptLanguage } : {},
    },
    cache: 'no-store',
  });

  if (response.status === 404) {
    return null;
  }
  if (!data) {
    throw new Error(`GET /v1/verify/{code} respondeu ${response.status}`);
  }
  return data;
}
