'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { useMe } from '@/hooks/use-me';
import { notifyError, notifySuccess } from '@/lib/notify';
import { DashboardView } from './dashboard-view';

/** Resultado do retorno do OAuth do GitHub (`?github=`); o fluxo completo é da T75. */
type GithubResult = { status: 'connected' | 'error'; code?: string };

/** Mostra o estado do candidato a partir do `/v1/me` (`useMe`). */
export function Dashboard({ github }: { github?: GithubResult }) {
  const t = useTranslations('Dashboard');
  const tGithub = useTranslations('Dashboard.github');
  const { me, failed, reload } = useMe();
  const githubStatus = github?.status;
  const githubCode = github?.code;

  // O retorno do OAuth chega pela URL (`?github=`); o resultado sai como toast, não dentro da tela.
  // Depois do aviso a query sai da URL, para que recarregar ou compartilhar o link não repita o toast.
  useEffect(() => {
    if (githubStatus === 'connected') {
      notifySuccess(tGithub('connected'));
    } else if (githubStatus === 'error') {
      notifyError(githubCode === 'GITHUB_IN_USE' ? tGithub('errorInUse') : tGithub('error'));
    } else {
      return;
    }
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, [githubStatus, githubCode, tGithub]);

  function renderContent() {
    if (me) {
      return <DashboardView me={me} />;
    }
    if (failed) {
      return (
        <div role="alert" className="flex items-center gap-4 text-small text-fail">
          {t('loadError')}
          <button
            type="button"
            onClick={() => void reload()}
            className="rounded-control border border-card-border px-4 py-2 font-semibold text-fg hover:bg-option"
          >
            {t('retry')}
          </button>
        </div>
      );
    }
    return (
      <p role="status" className="text-small text-fg-muted">
        {t('loading')}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {renderContent()}
    </div>
  );
}
