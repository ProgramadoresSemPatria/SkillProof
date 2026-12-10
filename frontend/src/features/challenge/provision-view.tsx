'use client';

import { useTranslations } from 'next-intl';
import type { Schemas } from '@/lib/api/client';
import { CARD, PRIMARY_BUTTON } from './styles';

type ChallengeState = Schemas['ChallengeState'];

interface ProvisionViewProps {
  state: ChallengeState;
  pending: boolean;
  error: boolean;
  onRetry: () => void;
}

/** Repositório em criação, ou o erro do GitHub com a opção de tentar de novo; o prazo só nasce depois (CHAL-05, CHAL-06). */
export function ProvisionView({ state, pending, error, onRetry }: ProvisionViewProps) {
  const t = useTranslations('Challenge.provision');
  const failure = state.status === 'PROVISION_FAILED' ? state.provisionError : null;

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
            <p className="text-small text-fg-muted">{t('failedBody')}</p>
            <p role="alert" className="rounded-control border border-fail-border bg-fail-bg p-4 font-mono text-small text-fail">
              {failure.message}
            </p>
            <div>
              <button type="button" onClick={onRetry} disabled={pending} className={PRIMARY_BUTTON}>
                {t('retry')}
              </button>
            </div>
            {error ? (
              <p role="alert" className="text-small text-fail">
                {t('actionError')}
              </p>
            ) : null}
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
