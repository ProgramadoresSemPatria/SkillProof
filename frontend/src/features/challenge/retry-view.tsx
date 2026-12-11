'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { RedoIcon, WarningIcon } from '@/components/icons';
import type { Schemas } from '@/lib/api/client';
import { MAX_TESTS_SCORE, TOTAL_STEPS } from './closed-view';
import { CARD, PRIMARY_BUTTON, SECONDARY_BUTTON } from './styles';

type ChallengeState = Schemas['ChallengeState'];

/** Nota mínima do desafio (REV-05); o contrato só a cita na descrição de `PASSED`. */
const PASSING_SCORE = 60;

const DASHBOARD_HREF = '/dashboard';

interface RetryViewProps {
  state: ChallengeState;
  onRedo: () => void;
}

/**
 * 1ª reprovação no desafio (ATT-06): o candidato pode refazer a etapa uma vez, num repositório novo com seed nova
 * (CHAL-19). A nota total não vem no `ChallengeState`; a tela mostra só o que o contrato traz.
 */
export function RetryView({ state, onRedo }: RetryViewProps) {
  const t = useTranslations('Challenge.redo');
  const closed = state.closed;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-small text-fg-muted">{t('eyebrow')}</p>
        <h1 className="mt-1 font-title text-title-2 leading-tight font-bold">{t('title')}</h1>
      </header>

      <section className={CARD}>
        <span className="inline-flex h-7 items-center gap-1.5 rounded-full whitespace-nowrap bg-warn-bg px-3 text-caption font-bold text-warn">
          <WarningIcon />
          {t('badge')}
        </span>
        <h2 className="mt-3 font-title text-title-2 leading-tight font-bold">
          {t('headline', { min: PASSING_SCORE })}
        </h2>
        <p className="mt-3 max-w-prose text-small text-fg-muted">{t('body', { min: PASSING_SCORE })}</p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={onRedo} className={PRIMARY_BUTTON}>
            {t('redo')}
            <RedoIcon />
          </button>
          <Link href={DASHBOARD_HREF} className={SECONDARY_BUTTON}>
            {t('toDashboard')}
          </Link>
        </div>
      </section>

      <dl className="grid gap-4 md:grid-cols-3">
        <Stat label={t('stats.tries')} value={t('stats.value', { value: state.tryNumber, max: state.maxTries })} />
        {closed ? (
          <>
            <Stat label={t('stats.stepsDone')} value={t('stats.value', { value: closed.stepsDone, max: TOTAL_STEPS })} />
            <Stat
              label={t('stats.testsScore')}
              value={t('stats.value', { value: closed.testsScore, max: MAX_TESTS_SCORE })}
            />
          </>
        ) : null}
      </dl>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card border border-card-border bg-card p-6">
      <dt className="text-small text-fg-muted">{label}</dt>
      <dd className="mt-2 font-title text-title-3 font-bold">{value}</dd>
    </div>
  );
}
