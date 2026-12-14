/** Início do OAuth do GitHub (GH-01): navegação do navegador, não `fetch`; o Next repassa `/api` à API. */
const GITHUB_CONNECT_PATH = '/api/v1/github/connect';

/** Telas para onde o callback do OAuth pode devolver a pessoa: a lista fechada do contrato (`returnTo`). */
export type GithubReturnTo = '/dashboard' | '/tracks' | '/attempt/challenge';

/** Link de "Conectar GitHub" que volta para a tela de onde a pessoa saiu. */
export function githubConnectHref(returnTo: GithubReturnTo): string {
  return `${GITHUB_CONNECT_PATH}?returnTo=${encodeURIComponent(returnTo)}`;
}

export const GITHUB_CHANNEL = 'skillproof-github';
/** localStorage: instante em que o OAuth abriu numa aba nova. Só então a aba que volta com `?github=` se fecha. */
export const GITHUB_TAB_FLAG = 'skillproof:github-tab';
/** sessionStorage: o mesmo instante, só na aba de origem; as outras abas da plataforma ignoram o resultado. */
export const GITHUB_ORIGIN_KEY = 'skillproof:github-origin';

/** Abre o OAuth numa aba nova (sem `features`, o navegador abre aba); `false` se bloqueou (aí vale a navegação normal do link). */
export function openGithubTab(href: string): boolean {
  // Sem BroadcastChannel a aba de origem nunca saberia o resultado: vale a navegação normal do link.
  if (typeof BroadcastChannel === 'undefined' || !window.open(href, 'skillproof-github')) {
    return false;
  }
  // Depois do `open`: a aba nova copia o sessionStorage na criação e não pode herdar a origem.
  const openedAt = String(Date.now());
  sessionStorage.setItem(GITHUB_ORIGIN_KEY, openedAt);
  localStorage.setItem(GITHUB_TAB_FLAG, openedAt);
  return true;
}

/** Resultado do retorno do OAuth, lido de `?github=connected|error&code=...`. */
export type GithubReturn = { status: 'connected' | 'error'; code?: string };

export type GithubReturnParams = { github?: string | string[]; code?: string | string[] };

function single(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : undefined;
}

/** Lê a query de retorno do OAuth; qualquer valor fora de `connected`/`error` é ignorado. */
export function parseGithubReturn({ github, code }: GithubReturnParams): GithubReturn | undefined {
  const status = single(github);
  return status === 'connected' || status === 'error' ? { status, code: single(code) } : undefined;
}
