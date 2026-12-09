import base from '@skillproof/config/eslint';
import nextVitals from 'eslint-config-next/core-web-vitals';
import { globalIgnores } from 'eslint/config';

const config = [...base, ...nextVitals, globalIgnores(['.next/**', 'next-env.d.ts'])];

export default config;
