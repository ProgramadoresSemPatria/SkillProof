import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { problemSchema } from './problem.schema';

// Único lugar que lê contracts/api.openapi.yaml em runtime: os exemplos dos
// decorators Swagger (signup/login/erros) vêm daqui pra nunca divergir do
// contrato oficial que o teste de contrato (T11) também usa como referência.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const officialContract: any = parse(readFileSync(join(__dirname, '../../contracts/api.openapi.yaml'), 'utf-8'));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveResponse(path: string, method: 'get' | 'post', status: string): any {
  const response = officialContract.paths[path][method].responses[status];
  if (response.$ref) {
    const name = (response.$ref as string).replace('#/components/responses/', '');
    return officialContract.components.responses[name];
  }
  return response;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function derefExample(example: { value?: unknown; $ref?: string }): any {
  if (example.$ref) {
    const name = example.$ref.replace('#/components/examples/', '');
    return officialContract.components.examples[name].value;
  }
  return example.value;
}

export function requestExample(path: string, method: 'get' | 'post', key: string): unknown {
  return derefExample(officialContract.paths[path][method].requestBody.content['application/json'].examples[key]);
}

export function responseExample(path: string, method: 'get' | 'post', status: string, key: string): unknown {
  const content = resolveResponse(path, method, status).content;
  const media = content['application/json'] ?? content['application/problem+json'];
  return derefExample(media.examples[key]);
}

/** Opções de `@ApiResponse` para um erro RFC 9457 com os exemplos do contrato oficial. */
export function problemResponse(path: string, method: 'get' | 'post', status: number, description: string, keys: string[]) {
  return {
    status,
    description,
    content: {
      'application/problem+json': {
        schema: problemSchema,
        examples: Object.fromEntries(keys.map((key) => [key, { summary: key, value: responseExample(path, method, String(status), key) }])),
      },
    },
  };
}
