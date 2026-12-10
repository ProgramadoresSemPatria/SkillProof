import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';
import { parse } from 'yaml';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app';

// As seis operações já implementadas. As demais rotas do YAML (github,
// config, attempts, ...) ainda não têm controller e não entram aqui — T11
// não exige rotas futuras.
const IMPLEMENTED_OPERATIONS: Array<{ method: 'get' | 'post'; path: string }> = [
  { method: 'get', path: '/v1/health' },
  { method: 'post', path: '/v1/auth/signup' },
  { method: 'post', path: '/v1/auth/login' },
  { method: 'post', path: '/v1/auth/refresh' },
  { method: 'post', path: '/v1/auth/logout' },
  { method: 'get', path: '/v1/me' },
];

// O Nest gera OpenAPI 3.0 (`enum`); o contrato oficial é 3.1 e usa `const`
// em valores fixos. Normaliza os dois pra comparar sem depender da palavra-
// chave usada.
function normalizeSchema(schema: Record<string, unknown>) {
  const properties = (schema.properties ?? {}) as Record<string, { type?: string; const?: unknown; enum?: unknown[] }>;
  return {
    required: [...((schema.required as string[] | undefined) ?? [])].sort(),
    properties: Object.fromEntries(
      Object.entries(properties).map(([name, prop]) => [
        name,
        { type: prop.type, values: prop.const !== undefined ? [prop.const] : (prop.enum ?? null) },
      ]),
    ),
  };
}

describe('T11 contrato OpenAPI', () => {
  let app: INestApplication;
  let generated: OpenAPIObject;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let official: any;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
    generated = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('SkillProof API').setVersion('1').build());
    official = parse(readFileSync(join(__dirname, '../contracts/api.openapi.yaml'), 'utf-8'));
  });

  afterAll(() => app.close());

  it.each(IMPLEMENTED_OPERATIONS)('T11 $method $path existe no YAML e no documento gerado', ({ method, path }) => {
    expect(official.paths[path]?.[method], `${path} ausente no YAML oficial`).toBeDefined();
    expect(generated.paths[path]?.[method], `${path} ausente no documento gerado pelo Nest`).toBeDefined();
  });

  it('T11 GET /v1/health: schema da resposta 200 bate com o contrato oficial', () => {
    const officialSchema = official.paths['/v1/health'].get.responses['200'].content['application/json'].schema;
    // O tipo de generated.paths admite ReferenceObject; na prática o Nest
    // sempre gera um ResponseObject inline aqui.
    const health200 = generated.paths['/v1/health']!.get!.responses['200'] as { content: { [k: string]: { schema: unknown } } };
    const generatedSchema = health200.content['application/json']!.schema as Record<string, unknown>;
    expect(normalizeSchema(generatedSchema)).toEqual(normalizeSchema(officialSchema));
  });
});
