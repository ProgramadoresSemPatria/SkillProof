import { createApiClient, type Schemas } from './api/client';

export type PublicConfig = Schemas['Config'];

/** Por quanto tempo o servidor do Next reaproveita a resposta do GET /v1/config. */
const CONFIG_REVALIDATE_SECONDS = 60;

/**
 * Lê o GET /v1/config no servidor: modo demo, tempos efetivos e regras de nota (DEMO-01, DEMO-02).
 * Sem `API_URL`, ou com a API fora do ar, devolve `null` e quem chama decide o que mostrar.
 */
export async function getPublicConfig(): Promise<PublicConfig | null> {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) {
    return null;
  }

  try {
    const api = createApiClient({
      baseUrl,
      requestInitExt: { next: { revalidate: CONFIG_REVALIDATE_SECONDS } },
    });
    const { data, response } = await api.GET('/v1/config');
    if (!data) {
      console.warn(`GET /v1/config respondeu ${response.status}`);
      return null;
    }
    return data;
  } catch (error) {
    console.warn('GET /v1/config falhou', error);
    return null;
  }
}

/** Diz se a API está em modo demo (DEMO-02). Sem a configuração, a página segue sem o selo. */
export async function isDemoMode(): Promise<boolean> {
  return (await getPublicConfig())?.demoMode ?? false;
}
