import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '../../messages/pt.json';
import { useGithubReturn } from '@/hooks/use-github-return';
import {
  GITHUB_CHANNEL,
  GITHUB_ORIGIN_KEY,
  GITHUB_TAB_FLAG,
  type GithubReturn,
  openGithubTab,
} from '@/lib/github';
import { GithubTabBridge } from './github-tab-bridge';

/** Faz o papel da página: o `useGithubReturn` real limpa a query num `useEffect`. */
function Page({ github }: { github?: GithubReturn }) {
  useGithubReturn(github);
  return null;
}

/** Mesma ordem do `app/layout.tsx`: a página (children) antes da ponte. */
function renderLayout(github?: GithubReturn) {
  return render(
    <NextIntlClientProvider locale="pt" messages={messages}>
      <Page github={github} />
      <GithubTabBridge />
    </NextIntlClientProvider>,
  );
}

describe('GithubTabBridge', () => {
  const close = vi.spyOn(window, 'close').mockImplementation(() => {});
  let received: unknown[];
  let listener: BroadcastChannel;

  beforeEach(() => {
    received = [];
    listener = new BroadcastChannel(GITHUB_CHANNEL);
    listener.onmessage = ({ data }) => received.push(data);
    close.mockClear();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    listener.close();
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
  });

  it('na aba do OAuth, mesmo com a página limpando a query, manda o resultado e fecha', async () => {
    const openedAt = String(Date.now());
    localStorage.setItem(GITHUB_TAB_FLAG, openedAt);
    window.history.replaceState(null, '', '/tracks?github=error&code=GITHUB_IN_USE');

    renderLayout({ status: 'error', code: 'GITHUB_IN_USE' });

    await vi.waitFor(() =>
      expect(received).toEqual([{ status: 'error', code: 'GITHUB_IN_USE', openedAt }]),
    );
    expect(close).toHaveBeenCalledOnce();
    expect(localStorage.getItem(GITHUB_TAB_FLAG)).toBeNull();
  });

  it('sem a marca da aba, a query não fecha a aba', async () => {
    window.history.replaceState(null, '', '/tracks?github=connected');

    renderLayout({ status: 'connected' });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(received).toEqual([]);
    expect(close).not.toHaveBeenCalled();
  });

  it('sem BroadcastChannel (Safari antigo) o layout não quebra e o link cai na navegação normal', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    expect(() => renderLayout()).not.toThrow();
    expect(openGithubTab('/api/v1/github/connect')).toBe(false);
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });

  describe('ao receber o resultado', () => {
    const result = { status: 'connected', openedAt: '123' };
    let sender: BroadcastChannel;
    let location: { pathname: string; search: string; href: string };

    beforeEach(() => {
      sender = new BroadcastChannel(GITHUB_CHANNEL);
      location = { pathname: '/tracks', search: '', href: '' };
      vi.stubGlobal('location', location);
    });

    afterEach(() => sender.close());

    it('a aba de origem recarrega a mesma tela com a query', async () => {
      sessionStorage.setItem(GITHUB_ORIGIN_KEY, '123');
      renderLayout();

      sender.postMessage(result);

      await vi.waitFor(() => expect(location.href).toBe('/tracks?github=connected'));
    });

    it('outra aba da plataforma não recarrega', async () => {
      sessionStorage.setItem(GITHUB_ORIGIN_KEY, '999');
      renderLayout();

      sender.postMessage(result);

      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(location.href).toBe('');
    });
  });
});
