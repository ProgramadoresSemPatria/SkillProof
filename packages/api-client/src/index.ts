import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './generated/schema.js';

export type { components, paths };
export type Schemas = components['schemas'];

/**
 * Cliente tipado do apps/api. A sessão vai nos cookies httpOnly da API, por isso
 * `credentials: 'include'` por padrão.
 */
export function createApiClient(options: ClientOptions) {
  return createClient<paths>({ credentials: 'include', ...options });
}

export type ApiClient = ReturnType<typeof createApiClient>;
