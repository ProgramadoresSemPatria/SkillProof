// Valida uma origem exata para CORS (FRONTEND_ORIGIN): esquema http/https,
// sem path/query/fragment/credenciais. Porta implícita é aceita porque
// `URL.origin` já normaliza a porta padrão do esquema.
export function parseOrigin(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.pathname !== '/' && url.pathname !== '') return null;
  if (url.search || url.hash || url.username || url.password) return null;
  return url.origin;
}
