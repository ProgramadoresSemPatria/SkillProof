'use client';

import { useTranslations } from 'next-intl';
import type { Schemas } from '@/lib/api/client';
import { githubConnectHref } from '@/lib/github';
import { CARD, PRIMARY_BUTTON } from './styles';

type ChallengeState = Schemas['ChallengeState'];

/** O callback do OAuth devolve a pessoa a esta tela, que refaz a criação do repositório com o token novo. */
const GITHUB_RECONNECT_HREF = githubConnectHref('/attempt/challenge');

interface ProvisionViewProps {
  state: ChallengeState;
  pending: boolean;
  onRetry: () => void;
}

/**
 * Repositório em criação, ou o erro do GitHub com a opção de tentar de novo; o prazo só nasce depois (CHAL-05, CHAL-06).
 * Com o token recusado (`GITHUB_TOKEN_REVOKED`) tentar de novo falharia igual: a saída é reconectar o GitHub.
 */
export function ProvisionView({ state, pending, onRetry }: ProvisionViewProps) {
  const t = useTranslations('Challenge.provision');
  const failure = state.status === 'PROVISION_FAILED' ? state.provisionError : null;
  const revoked = failure?.code === 'GITHUB_TOKEN_REVOKED';

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-small text-fg-muted">{t('eyebrow')}</p>
        <h1 className="mt-1 font-title text-title-2 leading-tight font-bold">
          {failure ? t('failedTitle') : t('creatingTitle')}
        </h1>
      </header>

      <section className={`${CARD} max-w-2xl`}>
        {failure ? (
          <div className="flex flex-col gap-4">
            <p className="text-small text-fg-muted">{revoked ? t('revokedBody') : t('failedBody')}</p>
            {!revoked && (
              <p role="alert" className="rounded-control border border-fail-border bg-fail-bg p-4 font-mono text-small text-fail">
                {failure.message}
              </p>
            )}
            <div>
              {revoked ? (
                <a href={GITHUB_RECONNECT_HREF} className={PRIMARY_BUTTON}>
                  {t('reconnect')}
                </a>
              ) : (
                <button type="button" onClick={onRetry} disabled={pending} className={PRIMARY_BUTTON}>
                  {t('retry')}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div role="status" className="flex flex-col gap-2">
            <p className="text-body font-bold">{t('creating')}</p>
            <p className="text-small text-fg-muted">{t('creatingHint')}</p>
          </div>
        )}
      </section>
    </div>
  );
}
