import type { components } from './generated/schema.js';

/** Falha do serviço de IA (4xx/5xx tipado ou corpo vazio): o job trata como falha com retry (REV-06). */
export class AiCallError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`ai ${status} ${code}`);
  }

  /** 413 (`PAYLOAD_TOO_LARGE`): o mesmo corpo seria recusado de novo, então o job pausa sem retry (contrato do `ai`). */
  get retryable(): boolean {
    return this.status !== 413;
  }
}

type Problem = components['schemas']['Problem'];

/** Desembrulha o resultado do openapi-fetch: devolve `data` ou lança `AiCallError`. Falha de rede já lança antes. */
export async function unwrapAi<T>(call: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await call;
  if (data === undefined) {
    throw new AiCallError(response.status, (error as Problem | undefined)?.code ?? 'AI_ERROR');
  }
  return data;
}
