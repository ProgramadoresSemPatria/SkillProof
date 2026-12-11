import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './generated/schema.js';

export type { components, paths };
export type AiSchemas = components['schemas'];

/**
 * Cliente tipado do serviço de IA, gerado de `ai/contracts/ai.openapi.yaml` (AD-008).
 * O serviço não tem autenticação própria: só o backend o alcança. O `baseUrl` vem de
 * `AI_SERVICE_URL`.
 */
export const AI_TIMEOUT_MS = 120_000;

/** Cada chamada tem prazo: um `ai` que aceita a conexão e não responde cai no retry e na pausa (REV-06), não pendura o job. */
export function createAiClient(options: ClientOptions & { baseUrl: string; timeoutMs?: number }) {
  const { timeoutMs = AI_TIMEOUT_MS, ...clientOptions } = options;
  return createClient<paths>({
    ...clientOptions,
    fetch: (request) => fetch(request, { signal: AbortSignal.timeout(timeoutMs) }),
  });
}

export type AiClient = ReturnType<typeof createAiClient>;
