import base from '@skillproof/config/eslint';
import { globalIgnores } from 'eslint/config';

const config = [...base, globalIgnores(['dist/**', 'src/generated/**'])];

export default config;
