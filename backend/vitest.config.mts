import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC emite os metadados de decorators que o Nest usa para injeção de dependência.
const plugins = [swc.vite({ module: { type: 'es6' } })];

export default defineConfig({
  test: {
    projects: [
      {
        plugins,
        test: { name: 'unit', include: ['src/**/domain/*.spec.ts'] },
      },
      {
        plugins,
        test: {
          name: 'e2e',
          include: ['test/**/*.e2e-spec.ts'],
          setupFiles: ['test/support/setup-e2e.ts'],
          // Specs e2e compartilham o mesmo Postgres de e2e; rodar em paralelo
          // causa corrida entre a limpeza de uma suíte e os dados de outra.
          fileParallelism: false,
        },
      },
    ],
  },
});
