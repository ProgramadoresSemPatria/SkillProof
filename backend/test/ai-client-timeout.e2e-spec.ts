import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unwrapAi } from '../src/infra/ai-client/call';
import { createAiClient } from '../src/infra/ai-client/client';

describe('REV-06 chamada ao ai com prazo', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    // Aceita a conexão e nunca responde.
    server = createServer(() => {});
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('REV-06 um ai que não responde dentro do prazo falha a chamada, para o job entrar no retry', async () => {
    const ai = createAiClient({ baseUrl, timeoutMs: 50 });

    await expect(unwrapAi(ai.POST('/v1/review', { body: {} as never }))).rejects.toThrow();
  });
});
