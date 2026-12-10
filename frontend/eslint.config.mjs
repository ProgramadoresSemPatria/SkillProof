import js from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import { globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const config = [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...nextVitals,
  globalIgnores(['.next/**', 'next-env.d.ts', 'src/lib/api/generated/**']),
];

export default config;
