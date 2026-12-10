import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Controller, Get, Module, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ApiExcludeEndpoint, DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import { parse } from 'yaml';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/create-app';

// As seis operações já implementadas, com o status de sucesso esperado. As
// demais rotas do YAML (github, config, attempts, ...) ainda não têm
// controller e não entram aqui — T11 não exige rotas futuras.
const IMPLEMENTED_OPERATIONS: Array<{ method: 'get' | 'post'; path: string; status: string }> = [
  { method: 'get', path: '/v1/health', status: '200' },
  { method: 'post', path: '/v1/auth/signup', status: '201' },
  { method: 'post', path: '/v1/auth/login', status: '200' },
  { method: 'post', path: '/v1/auth/refresh', status: '204' },
  { method: 'post', path: '/v1/auth/logout', status: '204' },
  { method: 'get', path: '/v1/me', status: '200' },
];

// As três que devolvem o shape `Me` no corpo (signup, login, /me); refresh e
// logout são 204 sem corpo, health já tem seu próprio teste de schema.
const ME_SHAPED_OPERATIONS = IMPLEMENTED_OPERATIONS.filter(
  (op) => op.path === '/v1/auth/signup' || op.path === '/v1/auth/login' || op.path === '/v1/me',
);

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

// Só o conjunto de campos (obrigatórios + nomes), sem comparar o tipo
// interno de cada um — o suficiente pra pegar um campo renomeado/removido/
// adicionado no shape `Me` sem duplicar aqui o schema aninhado inteiro do
// YAML (user, activeAttempt, eligibility, ...).
function fieldSet(schema: Record<string, unknown>) {
  return {
    required: [...((schema.required as string[] | undefined) ?? [])].sort(),
    keys: Object.keys((schema.properties ?? {}) as Record<string, unknown>).sort(),
  };
}

// Respostas de erro documentadas nesta rodada (exemplos reais do YAML,
// conferidos contra `Problem`, nunca contra `Me`).
const ERROR_RESPONSES: Array<{ method: 'get' | 'post'; path: string; status: string }> = [
  { method: 'post', path: '/v1/auth/signup', status: '400' },
  { method: 'post', path: '/v1/auth/signup', status: '409' },
  { method: 'post', path: '/v1/auth/login', status: '400' },
  { method: 'post', path: '/v1/auth/login', status: '401' },
  { method: 'post', path: '/v1/auth/login', status: '423' },
  { method: 'get', path: '/v1/me', status: '401' },
  { method: 'post', path: '/v1/auth/refresh', status: '401' },
];

interface RouteLayer {
  rawPath?: string | string[];
  route?: { path: string | string[]; methods: Record<string, boolean> };
  handle?: { stack?: RouteLayer[] };
}

const INFRASTRUCTURE_OPERATIONS = new Set([
  'get /v1/docs/swagger-ui-init.js',
  'get /v1/docs/docs/swagger-ui-init.js',
  'get /v1/docs',
  'get /v1/docs/index.html',
  'get /v1/docs/LICENSE',
  'get /v1/docs/',
  'get /v1/docs-json',
  'get /v1/docs-yaml',
]);

function paths(value: string | string[] | undefined): string[] {
  if (value === undefined) return ['/'];
  const result = Array.isArray(value) ? value : [value];
  if (!result.every((path) => typeof path === 'string')) {
    throw new Error('Não é possível verificar uma rota Express com caminho não textual');
  }
  return result;
}

function registeredOperations(app: INestApplication): string[] {
  const server = app.getHttpAdapter().getInstance() as { router: { stack: RouteLayer[] } };
  const operations: string[] = [];
  let notFoundHandlers = 0;

  function collect(layers: RouteLayer[], prefix = '') {
    for (const layer of layers) {
      if (layer.route) {
        for (const routePath of paths(layer.route.path)) {
          for (const [method, enabled] of Object.entries(layer.route.methods)) {
            if (!enabled) continue;
            // O Nest registra esse wildcard interno para responder 404.
            if (prefix === '/v1' && routePath === '*path' && method === '_all') {
              notFoundHandlers += 1;
              continue;
            }
            const path = `${prefix}/${routePath}`.replace(/\/+/g, '/').replace(/:([A-Za-z0-9_]+)/g, '{$1}');
            const operation = `${method} ${path}`;
            if (!INFRASTRUCTURE_OPERATIONS.has(operation)) operations.push(operation);
          }
        }
      } else if (layer.handle?.stack) {
        for (const mount of paths(layer.rawPath)) {
          collect(layer.handle.stack, `${prefix}/${mount}`.replace(/\/+/g, '/').replace(/\/$/, ''));
        }
      }
    }
  }

  collect(server.router.stack);
  if (notFoundHandlers > 1) throw new Error('Rota wildcard adicional coincide com o fallback interno do Nest');
  return [...new Set(operations)].sort();
}

function uncoveredOperations(app: INestApplication, document: OpenAPIObject, covered: string[]): string[] {
  const coverage = new Set(covered);
  return registeredOperations(app).filter((operation) => {
    const separator = operation.indexOf(' ');
    const method = operation.slice(0, separator);
    const path = operation.slice(separator + 1);
    const item = document.paths[path];
    return !coverage.has(operation) || !item?.[method as keyof typeof item];
  });
}

@Controller('coverage-probe')
class CoverageProbeController {
  @Get('documented')
  documented() {
    return { ok: true };
  }

  @Get('undocumented')
  @ApiExcludeEndpoint()
  undocumented() {
    return { ok: true };
  }

  @Get('item/:id')
  item() {
    return { ok: true };
  }
}

@Module({ controllers: [CoverageProbeController] })
class CoverageProbeModule {}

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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function officialResponseSchema(path: string, method: 'get' | 'post', status: string): any {
    const schema = official.paths[path][method].responses[status]?.content?.['application/json']?.schema;
    if (schema?.$ref) {
      const name = (schema.$ref as string).replace('#/components/schemas/', '');
      return official.components.schemas[name];
    }
    return schema;
  }

  function generatedResponseSchema(path: string, method: 'get' | 'post', status: string): Record<string, unknown> | undefined {
    const op = generated.paths[path]?.[method] as { responses?: Record<string, { content?: Record<string, { schema?: unknown }> }> };
    return op?.responses?.[status]?.content?.['application/json']?.schema as Record<string, unknown> | undefined;
  }

  function generatedResponseExamples(path: string, method: 'get' | 'post', status: string): Record<string, { value: Record<string, unknown> }> {
    const op = generated.paths[path]?.[method] as {
      responses?: Record<string, { content?: Record<string, { examples?: Record<string, { value: Record<string, unknown> }> }> }>;
    };
    return op?.responses?.[status]?.content?.['application/json']?.examples ?? {};
  }

  // Erros sempre em application/problem+json (RFC 9457) — o filtro real
  // (`ProblemDetailsFilter`) manda esse mime; sem fallback pra application/json,
  // pra pegar uma regressão no content-type do doc gerado.
  function generatedErrorExamples(path: string, method: 'get' | 'post', status: string): Record<string, { value: Record<string, unknown> }> {
    const op = generated.paths[path]?.[method] as {
      responses?: Record<string, { content?: Record<string, { examples?: Record<string, { value: Record<string, unknown> }> }> }>;
    };
    return op?.responses?.[status]?.content?.['application/problem+json']?.examples ?? {};
  }

  it('T11 toda rota implementada está documentada e coberta pelo teste de contrato', () => {
    const covered = IMPLEMENTED_OPERATIONS.map(({ method, path }) => `${method} ${path}`);
    expect(uncoveredOperations(app, generated, covered)).toEqual([]);
  });

  it('T11 detecta rota HTTP implementada ausente do Swagger e preserva rota documentada', async () => {
    const probe = await NestFactory.create(CoverageProbeModule, { logger: false });
    try {
      probe.setGlobalPrefix('v1');
      await probe.init();
      const document = SwaggerModule.createDocument(probe, new DocumentBuilder().setTitle('probe').setVersion('1').build());
      const documented = 'get /v1/coverage-probe/documented';
      const undocumented = 'get /v1/coverage-probe/undocumented';
      const parameterized = 'get /v1/coverage-probe/item/{id}';

      await request(probe.getHttpServer()).get('/v1/coverage-probe/documented').expect(200, { ok: true });
      await request(probe.getHttpServer()).get('/v1/coverage-probe/undocumented').expect(200, { ok: true });
      await request(probe.getHttpServer()).get('/v1/coverage-probe/item/123').expect(200, { ok: true });
      expect(document.paths['/v1/coverage-probe/undocumented']).toBeUndefined();
      expect(uncoveredOperations(probe, document, [documented, undocumented, parameterized])).toEqual([undocumented]);
      expect(uncoveredOperations(probe, document, [undocumented, parameterized])).toEqual([documented, undocumented]);
    } finally {
      await probe.close();
    }
  });

  it.each(IMPLEMENTED_OPERATIONS)('T11 $method $path responde $status no YAML e no documento gerado', ({ method, path, status }) => {
    expect(official.paths[path]?.[method]?.responses?.[status], `${path} sem resposta ${status} no YAML oficial`).toBeDefined();
    const op = generated.paths[path]?.[method] as { responses?: Record<string, unknown> } | undefined;
    expect(op?.responses?.[status], `${path} sem resposta ${status} no documento gerado pelo Nest`).toBeDefined();
  });

  it('T11 GET /v1/health: schema da resposta 200 bate com o contrato oficial', () => {
    const officialSchema = officialResponseSchema('/v1/health', 'get', '200');
    const generatedSchema = generatedResponseSchema('/v1/health', 'get', '200')!;
    expect(normalizeSchema(generatedSchema)).toEqual(normalizeSchema(officialSchema));
  });

  it.each(ME_SHAPED_OPERATIONS)(
    'T11 $method $path: corpo da resposta $status tem os mesmos campos do contrato (Me)',
    ({ method, path, status }) => {
      const officialSchema = officialResponseSchema(path, method, status);
      const generatedSchema = generatedResponseSchema(path, method, status)!;
      expect(fieldSet(generatedSchema)).toEqual(fieldSet(officialSchema));
    },
  );

  it.each(ME_SHAPED_OPERATIONS)(
    'T11 $method $path: exemplo de sucesso $status tem os campos obrigatórios do contrato (Me)',
    ({ method, path, status }) => {
      const required = officialResponseSchema(path, method, status).required as string[];
      const examples = Object.values(generatedResponseExamples(path, method, status));
      expect(examples.length, `${path} $status sem exemplo no documento gerado pelo Nest`).toBeGreaterThan(0);
      for (const example of examples) {
        for (const key of required) {
          expect(example.value, `exemplo de ${path} ${status} sem o campo obrigatório "${key}"`).toHaveProperty(key);
        }
      }
    },
  );

  it.each(ERROR_RESPONSES)('T11 $method $path: exemplo(s) de erro $status têm os campos obrigatórios do contrato (Problem) em application/problem+json', ({ method, path, status }) => {
    const required = official.components.schemas.Problem.required as string[];
    const examples = Object.values(generatedErrorExamples(path, method, status));
    expect(examples.length, `${path} ${status} sem exemplo em application/problem+json no documento gerado pelo Nest`).toBeGreaterThan(0);
    for (const example of examples) {
      for (const key of required) {
        expect(example.value, `exemplo de erro ${path} ${status} sem o campo obrigatório "${key}"`).toHaveProperty(key);
      }
    }
  });
});
