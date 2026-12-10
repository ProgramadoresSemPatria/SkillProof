import { createApiClient } from './client';

/** Para onde a pessoa vai depois de entrar, quando não há `next` válido. */
const DEFAULT_NEXT = '/dashboard';

/** Prefixo servido pelo Next, que repassa para a API (rewrites no `next.config.ts`). */
const API_PREFIX = '/api';

const REFRESH_PATH = '/v1/auth/refresh';

/** Chamadas em que um 401 é resposta normal (senha errada, sessão vencida), não sessão caída. */
const NO_REFRESH_PATHS = new Set(['/v1/auth/login', '/v1/auth/signup', REFRESH_PATH, '/v1/auth/logout']);

/** Telas em que não faz sentido redirecionar ao login, porque já são o login. */
const AUTH_SCREENS = ['/login', '/signup'];

/** Origem fictícia: só serve para checar se o destino normalizado continua no próprio app. */
const NEXT_BASE = 'http://next.invalid';

/** Caracteres de controle e barra invertida, que o parser de URL remove ou converte. */
function hasUnsafeNextChar(value: string): boolean {
  return Array.from(value).some((char) => {
    const code = char.charCodeAt(0);
    return code <= 0x1f || code === 0x7f || char === '\\';
  });
}

/**
 * Aceita só caminhos internos do app, para o `?next=` não virar um redirecionamento
 * aberto. O parser de URL remove tabulações e quebras de linha e trata `\` como `/`,
 * então o valor é recusado se tiver esses caracteres, e o resultado só vale se, depois
 * de normalizado, continuar na mesma origem. Devolve o caminho normalizado, nunca a
 * string original.
 */
export function safeNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || hasUnsafeNextChar(raw)) {
    return DEFAULT_NEXT;
  }
  let url: URL;
  try {
    url = new URL(raw, NEXT_BASE);
  } catch {
    return DEFAULT_NEXT;
  }
  // `/.//host` normaliza para o caminho `//host`, que o navegador leria como outra origem.
  if (url.origin !== NEXT_BASE || url.pathname.startsWith('//')) {
    return DEFAULT_NEXT;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

type RequestFetch = (request: Request) => Promise<Response>;

/** O que a renovação usa do `navigator.locks` (Web Locks): exclusão mútua entre as abas da origem. */
interface RefreshLocks {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
}

interface SessionApiOptions {
  fetch?: RequestFetch;
  navigate?: (url: string) => void;
  /** Sem ele (navegador sem Web Locks), a renovação só é coordenada dentro da aba. */
  locks?: RefreshLocks;
}

/**
 * Tempo máximo do refresh. Ele roda sob o cadeado, então um refresh que trava seguraria a
 * renovação de todas as abas; estourado, conta como falha, como uma queda de rede.
 */
export const REFRESH_TIMEOUT_MS = 10_000;

/** Nome do cadeado da renovação, igual em todas as abas. */
const REFRESH_LOCK = 'skillproof-session-refresh';

function browserLocks(): RefreshLocks | undefined {
  return typeof navigator !== 'undefined' && 'locks' in navigator ? navigator.locks : undefined;
}

/**
 * Cliente da API para o navegador (AUTH-07). Um 401 tenta renovar a sessão uma vez,
 * refaz a chamada e, se não der, leva ao login guardando a tela atual em `?next=`.
 */
export function createSessionApi({
  fetch: baseFetch = (request) => fetch(request),
  navigate = (url) => window.location.assign(url),
  locks = browserLocks(),
}: SessionApiOptions = {}) {
  const baseUrl = `${window.location.origin}${API_PREFIX}`;

  // O refresh token é rotativo e o cookie é o mesmo em todas as abas: dois refresh ao mesmo
  // tempo mandam o mesmo token, e o segundo é recusado. A promessa junta as chamadas da aba;
  // o cadeado do navegador põe em fila as renovações de abas diferentes, e quem espera usa o
  // cookie que a outra aba acabou de rotacionar. A rotação do backend não muda.
  let refreshing: Promise<boolean> | null = null;

  function requestRefresh(): Promise<boolean> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REFRESH_TIMEOUT_MS);
    return baseFetch(
      new Request(`${baseUrl}${REFRESH_PATH}`, { method: 'POST', credentials: 'include', signal: controller.signal }),
    )
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => clearTimeout(timer));
  }

  function refreshSession(): Promise<boolean> {
    // `requestRefresh` nunca rejeita, então uma rejeição do cadeado é falha do próprio cadeado:
    // renova sem ele em vez de derrubar a sessão.
    refreshing ??= (locks ? locks.request(REFRESH_LOCK, requestRefresh).catch(requestRefresh) : requestRefresh()).finally(
      () => {
        refreshing = null;
      },
    );
    return refreshing;
  }

  function goToLogin() {
    const { pathname, search } = window.location;
    if (AUTH_SCREENS.some((screen) => pathname === screen || pathname.startsWith(`${screen}/`))) {
      return;
    }
    navigate(`/login?next=${encodeURIComponent(`${pathname}${search}`)}`);
  }

  async function fetchWithSession(request: Request): Promise<Response> {
    const retry = request.clone();
    const response = await baseFetch(request);
    if (response.status !== 401) {
      return response;
    }

    const path = new URL(request.url).pathname.slice(API_PREFIX.length);
    if (NO_REFRESH_PATHS.has(path)) {
      return response;
    }

    if (await refreshSession()) {
      const retried = await baseFetch(retry);
      if (retried.status !== 401) {
        return retried;
      }
    }
    goToLogin();
    return response;
  }

  return createApiClient({ baseUrl, fetch: fetchWithSession });
}

let sharedApi: ReturnType<typeof createSessionApi> | undefined;

/** Cliente único do navegador, criado na primeira chamada (não existe no servidor). */
export function browserApi() {
  sharedApi ??= createSessionApi();
  return sharedApi;
}
