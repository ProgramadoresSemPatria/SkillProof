'use client';

import { useLayoutEffect } from 'react';
import { GITHUB_CHANNEL, GITHUB_ORIGIN_KEY, GITHUB_TAB_FLAG, parseGithubReturn } from '@/lib/github';

// shortcut: uma aba aberta à mão em `?github=` dentro desse prazo, depois de um OAuth abandonado, também se fecha.
const TAB_FLAG_TTL_MS = 5 * 60 * 1000;

/**
 * Pontas do OAuth em aba nova. Na aba do OAuth, o callback volta a uma tela do web com `?github=`: o
 * resultado vai para a aba de origem e a aba se fecha. A de origem recarrega a mesma tela com a query,
 * e o `useGithubReturn` mostra o aviso e traz o estado novo (`/me`). As outras abas ignoram.
 * BroadcastChannel e não `window.opener`: o GitHub pode cortar o vínculo com a aba que abriu.
 * `useLayoutEffect`: a query tem de ser lida antes de o `useGithubReturn` da página (um `useEffect`) limpá-la.
 */
export function GithubTabBridge() {
  useLayoutEffect(() => {
    // Safari antes do 15.4 não tem BroadcastChannel; esta ponte está no layout raiz e não pode derrubar o app.
    if (typeof BroadcastChannel === 'undefined') {
      return;
    }
    const channel = new BroadcastChannel(GITHUB_CHANNEL);
    const params = new URLSearchParams(window.location.search);
    const returned = parseGithubReturn({
      github: params.get('github') ?? undefined,
      code: params.get('code') ?? undefined,
    });
    const openedAt = localStorage.getItem(GITHUB_TAB_FLAG);

    if (returned && openedAt && Date.now() - Number(openedAt) < TAB_FLAG_TTL_MS) {
      localStorage.removeItem(GITHUB_TAB_FLAG);
      channel.postMessage({ ...returned, openedAt });
      window.close();
    }

    channel.onmessage = ({ data }) => {
      const result = parseGithubReturn({ github: data?.status, code: data?.code });
      if (result && data.openedAt === sessionStorage.getItem(GITHUB_ORIGIN_KEY)) {
        const query = new URLSearchParams({ github: result.status, ...(result.code && { code: result.code }) });
        // Recarga de verdade, não `router.replace`: o `useMe` só busca `/me` ao montar, e o botão precisa sumir.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = `${window.location.pathname}?${query}`;
      }
    };
    return () => channel.close();
  }, []);

  return null;
}
