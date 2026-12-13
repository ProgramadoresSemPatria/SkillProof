/**
 * Compara dois DATABASE_URL pelo destino real (host normalizado, porta e
 * nome do banco), não pelo texto bruto: `localhost` e `127.0.0.1` com a
 * mesma porta/banco são o mesmo destino, mesmo com strings diferentes.
 * Usado para abortar testes e2e antes de rodar `deleteMany()` sem filtro
 * contra um banco que não é o de teste isolado (ver setup-e2e.ts).
 */
export function isSameDatabaseTarget(a: string, b: string): boolean {
  return normalizeDatabaseUrl(a) === normalizeDatabaseUrl(b);
}

const LOOPBACK_HOST = '127.0.0.1';

function normalizeDatabaseUrl(raw: string): string {
  const url = new URL(raw);
  const host = url.hostname === 'localhost' ? LOOPBACK_HOST : url.hostname;
  const port = url.port || '5432';
  return `${host}:${port}${url.pathname}`;
}
