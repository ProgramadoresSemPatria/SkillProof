import { posix } from 'node:path';

/**
 * Quais arquivos do repositório do candidato vão para a revisão (REV-01): só código da solução,
 * sem dependências, lockfiles, binários, dados nem os arquivos protegidos da plataforma.
 * O `ai` conta os tokens e corta o excesso; aqui só se protege o corpo de 2 MB da requisição.
 */
export interface RepoFile {
  path: string;
  size: number;
}

const CODE_EXTENSIONS = new Set([
  '.py', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.java', '.kt', '.go', '.rs', '.rb', '.php', '.cs', '.sql', '.sh', '.toml', '.yaml', '.yml', '.json',
]);
const IGNORED_DIRS = new Set(['node_modules', '.venv', 'venv', '__pycache__', 'dist', 'build', '.git', 'data', 'datasets', 'fixtures', 'coverage', '.pytest_cache']);
const PROTECTED_PREFIXES = ['.github/', 'grader/'];
const PROTECTED_FILES = new Set(['STEPS.md', 'skillproof.config.json']);
const LOCKFILES = new Set(['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'uv.lock', 'poetry.lock', 'Pipfile.lock', 'Cargo.lock', 'go.sum', 'composer.lock', 'Gemfile.lock']);

export const MAX_FILE_BYTES = 100_000;
export const MAX_TOTAL_BYTES = 1_500_000;

export function isReviewable(path: string): boolean {
  const name = posix.basename(path);
  if (PROTECTED_FILES.has(name) && !path.includes('/')) return false;
  if (PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix))) return false;
  if (name.startsWith('Dockerfile') || LOCKFILES.has(name)) return false;
  if (path.split('/').slice(0, -1).some((dir) => IGNORED_DIRS.has(dir))) return false;
  return CODE_EXTENSIONS.has(posix.extname(name).toLowerCase());
}

/** Ordem alfabética estável: a defesa reenvia os mesmos arquivos na mesma ordem para o cache de prompt valer. */
export function selectCodeFiles(files: readonly RepoFile[]): string[] {
  const selected: string[] = [];
  let total = 0;
  for (const file of [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
    if (!isReviewable(file.path) || file.size > MAX_FILE_BYTES || file.size === 0) continue;
    if (total + file.size > MAX_TOTAL_BYTES) continue;
    total += file.size;
    selected.push(file.path);
  }
  return selected;
}
