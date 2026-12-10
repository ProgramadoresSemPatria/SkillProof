'use client';

import { useTranslations } from 'next-intl';
import { useMe } from '@/hooks/use-me';
import { DashboardView } from './dashboard-view';

type GithubResult = { status: 'connected' | 'error'; code?: string };

/** Mostra o estado do candidato a partir do `/v1/me` (`useMe`). */
export function Dashboard({ github }: { github?: GithubResult }) {
  const t = useTranslations('Dashboard');
  const { me, failed, reload } = useMe();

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
      {github ? <GithubNotice result={github} /> : null}
      {renderContent()}
    </div>
  );
}

/** Resultado do retorno do OAuth do GitHub (`?github=`); o fluxo completo é da T75. */
function GithubNotice({ result }: { result: GithubResult }) {
  const t = useTranslations('Dashboard.github');
  const ok = result.status === 'connected';
  let message = t('connected');
  if (!ok) {
    message = result.code === 'GITHUB_IN_USE' ? t('errorInUse') : t('error');
  }
  return (
    <p
      role={ok ? 'status' : 'alert'}
      className={`rounded-control border px-4 py-3 text-small ${
        ok ? 'border-pass-border bg-pass-bg text-pass' : 'border-fail-border bg-fail-bg text-fail'
      }`}
    >
      {message}
    </p>
  );
}
