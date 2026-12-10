'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { RedoIcon, WarningIcon } from '@/components/icons';
import type { Schemas } from '@/lib/api/client';

type TheoryState = Schemas['TheoryState'];
type TheoryResult = Schemas['TheoryResult'];

/** Nota mínima da teoria (THEO-08); o contrato não a devolve. */
const PASSING_SCORE = 60;

const NEXT_STAGE_HREF = '/attempt/challenge';
const DASHBOARD_HREF = '/dashboard';

const RING_RADIUS = 52;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const PRIMARY_BUTTON =
  'inline-flex h-12 items-center justify-center gap-2 rounded-control bg-purple px-6 text-small font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60';
const SECONDARY_BUTTON =
  'inline-flex h-12 items-center justify-center gap-2 rounded-control border border-card-border px-5 text-small font-bold transition-colors hover:bg-option';

type Status = 'PASSED' | 'RETRY_AVAILABLE' | 'FAILED';

const TONE = {
  PASSED: { text: 'text-pass', stroke: 'stroke-pass', badge: 'bg-pass-bg text-pass' },
  RETRY_AVAILABLE: { text: 'text-warn', stroke: 'stroke-warn', badge: 'bg-warn-bg text-warn' },
  FAILED: { text: 'text-fail', stroke: 'stroke-fail', badge: 'bg-fail-bg text-fail' },
} as const;

function statusOf(state: TheoryState, result: TheoryResult): Status {
  if (result.passed) {
    return 'PASSED';
  }
  return state.status === 'RETRY_AVAILABLE' ? 'RETRY_AVAILABLE' : 'FAILED';
}

interface ResultViewProps {
  state: TheoryState;
  result: TheoryResult;
  pending: boolean;
  error: boolean;
  onRedo: () => void;
}

/** Resultado da etapa: aprovada, pode refazer (THEO-10) ou tentativa encerrada (THEO-08, THEO-09). */
export function ResultView({ state, result, pending, error, onRedo }: ResultViewProps) {
  const t = useTranslations('Theory.result');
  const common = useTranslations('Theory');
  const locale = useLocale();
  const status = statusOf(state, result);
  const tone = TONE[status];

  const bodyKey = status === 'FAILED' && result.cooldownUntil ? 'FAILED_UNTIL' : status;
  const until = result.cooldownUntil
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
        new Date(result.cooldownUntil),
      )
    : '';
  const values = { correct: result.correctCount, total: result.total, min: PASSING_SCORE, until };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-small text-fg-muted">{common('eyebrow')}</p>
        <h1 className="mt-1 font-title text-title-2 leading-tight font-bold">{t('title')}</h1>
      </header>

      <section className="flex flex-wrap items-center gap-8 rounded-card border border-card-border bg-card p-5 sm:p-8">
        <div className="relative size-44 shrink-0">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true" focusable="false">
            <circle cx="60" cy="60" r={RING_RADIUS} fill="none" strokeWidth="10" className="stroke-line" />
            <circle
              cx="60"
              cy="60"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - result.score / 100)}
              className={tone.stroke}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-title text-title-1 leading-none font-bold">{result.score}</span>
            <span className="mt-1 text-caption text-fg-subtle">{t('scoreOf')}</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 basis-60">
          <span className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 whitespace-nowrap text-caption font-bold ${tone.badge}`}>
            {status === 'RETRY_AVAILABLE' ? <WarningIcon /> : null}
            {t(`badge.${status}`)}
          </span>
          <h2 className="mt-3 font-title text-title-2 leading-tight font-bold">
            {status === 'PASSED' ? (
              <span className={tone.text}>{t('headline.PASSED', values)}</span>
            ) : (
              t('headline.below', { ...values, score: result.score })
            )}
          </h2>
          <p className="mt-3 max-w-prose text-small text-fg-muted">{t(`body.${bodyKey}`, values)}</p>

          <div className="mt-5 flex flex-wrap gap-3">
            {status === 'PASSED' ? (
              <Link href={NEXT_STAGE_HREF} className={PRIMARY_BUTTON}>
                {t('toChallenge')}
              </Link>
            ) : null}
            {status === 'RETRY_AVAILABLE' ? (
              <button type="button" onClick={onRedo} disabled={pending} className={PRIMARY_BUTTON}>
                {t('redo')}
                <RedoIcon />
              </button>
            ) : null}
            {status === 'PASSED' ? null : (
              <Link href={DASHBOARD_HREF} className={SECONDARY_BUTTON}>
                {t('toDashboard')}
              </Link>
            )}
          </div>
          {error ? (
            <p role="alert" className="mt-4 text-small text-fail">
              {common('actionError')}
            </p>
          ) : null}
        </div>
      </section>

      <dl className="grid gap-4 md:grid-cols-3">
        <Stat label={t('stats.correct')} value={t('stats.correctValue', values)} />
        <Stat
          label={t('stats.tries')}
          value={t('stats.triesValue', { tryNumber: state.tryNumber, maxTries: state.maxTries })}
        />
        <Stat label={t('stats.minimum')} value={String(PASSING_SCORE)} />
      </dl>

      <section className="rounded-card border border-card-border bg-info p-5">
        <h2 className="text-small font-bold">{t('privacy.title')}</h2>
        <p className="mt-1 text-small text-info-fg">{t('privacy.body')}</p>
      </section>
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
