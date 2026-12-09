import { createApiClient } from '@skillproof/api-client';

/** Por quanto tempo o servidor do Next reaproveita a resposta do GET /v1/config. */
const CONFIG_REVALIDATE_SECONDS = 60;

/**
 * Diz se a API está em modo demo (DEMO-02), lendo o GET /v1/config no servidor.
 * Sem `API_URL`, ou com a API fora do ar, a página segue sem o selo.
 */
export async function isDemoMode(): Promise<boolean> {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) {
    return false;
  }

  try {
    const api = createApiClient({
      baseUrl,
      requestInitExt: { next: { revalidate: CONFIG_REVALIDATE_SECONDS } },
    });
    const { data, response } = await api.GET('/v1/config');
    if (!data) {
      console.warn(`GET /v1/config respondeu ${response.status}; seguindo sem o selo do modo demo`);
      return false;
    }
    return data.demoMode;
  } catch (error) {
    console.warn('GET /v1/config falhou; seguindo sem o selo do modo demo', error);
    return false;
  }
}
