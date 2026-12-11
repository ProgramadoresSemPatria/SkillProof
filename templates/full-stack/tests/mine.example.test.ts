// Exemplo de teste seu (node:test). Rode com `npm test`. Arquivos tests/mine.*.test.ts podem
// mudar em qualquer etapa; os testes da plataforma ficam fora do seu repositório.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadConfig } from '../src/config.ts';

test('a variante tem slot e horário de funcionamento', () => {
  const config = loadConfig();
  assert.ok(config.slotMinutes > 0);
  assert.ok(config.openHour < config.closeHour);
});
