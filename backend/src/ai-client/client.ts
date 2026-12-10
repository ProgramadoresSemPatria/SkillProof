import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './generated/schema.js';

export type { components, paths };
export type AiSchemas = components['schemas'];

/**
 * Cliente tipado do serviço de IA, gerado de `ai/contracts/ai.openapi.yaml` (AD-008).
 * O serviço não tem autenticação própria: só o backend o alcança. O `baseUrl` vem de
 * `AI_SERVICE_URL`.
 */
export function createAiClient(options: ClientOptions & { baseUrl: string }) {
  return createClient<paths>(options);
}

export type AiClient = ReturnType<typeof createAiClient>;
