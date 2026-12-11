import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { responseExample } from '../src/common/openapi-contract';
import { createApp } from '../src/create-app';

describe('T30 GET /v1/config', () => {
  let app: INestApplication | undefined;
  const original = process.env.DEMO_MODE;

  afterEach(async () => {
    await app?.close();
    app = undefined;
    if (original === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = original;
  });

  async function getConfig(demoMode: 'true' | 'false') {
    process.env.DEMO_MODE = demoMode;
    app = await createApp();
    await app.init();
    // Rota pública (sem cookie): o web lê antes do login para mostrar o selo.
    return request(app.getHttpServer()).get('/v1/config');
  }

  it('DEMO-01 DEMO-02 com DEMO_MODE=true devolve demoMode e os tempos do modo demo', async () => {
    const res = await getConfig('true');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(responseExample('/v1/config', 'get', '200', 'modo-demo'));
  });

  it('DEMO-01 DEMO-02 com DEMO_MODE=false devolve os tempos normais', async () => {
    const res = await getConfig('false');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(responseExample('/v1/config', 'get', '200', 'normal'));
  });
});
