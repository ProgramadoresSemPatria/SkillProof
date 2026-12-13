'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import type { Schemas } from '@/lib/api/client';
import { attemptRoute } from '@/lib/attempt-route';
import { formatCountdown, useCountdown } from './use-countdown';

type Me = Schemas['Me'];
type Attempt = NonNullable<Me['activeAttempt']>;
type Certificate = NonNullable<Me['certificate']>;
type Stage = Schemas['Stage'];

const CARD = 'rounded-card border border-card-border bg-card';
const PRIMARY_BUTTON =
  'inline-flex h-12 items-center justify-center gap-2 rounded-control bg-purple px-6 text-small font-bold whitespace-nowrap text-white transition-opacity hover:opacity-90';
const SECONDARY_BUTTON =
  'inline-flex h-12 items-center justify-center gap-2 rounded-control border border-card-border px-5 text-small font-bold whitespace-nowrap transition-colors hover:bg-option';

const STAGE_KEY = { THEORY: 'theory', CHALLENGE: 'challenge', DEFENSE: 'defense' } as const;

/** Etapa que a rota de `ATTEMPT_ROUTES` abre, pelo status da tentativa. */
const STATUS_STAGE_KEY: Partial<Record<Schemas['AttemptStatus'], keyof Attempt['stages']>> = {
  THEORY: 'theory',
  CHALLENGE: 'challenge',
  ANALYZING: 'challenge',
  DEFENSE: 'defense',
  EVALUATING: 'defense',
};

function useDateFormat() {
  const locale = useLocale();
  return {
    dateTime: (iso: string) =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso)),
    date: (iso: string) =>
      new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(
        new Date(iso),
      ),
  };
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** O dashboard escolhe um dos cinco estados pelo que a API devolve em `/v1/me` (ATT-03, ATT-09). */
export function DashboardView({ me }: { me: Me }) {
  const { activeAttempt, certificate, cooldownUntil, eligibility } = me;

  if (activeAttempt?.status === 'PAUSED') {
    return <PausedCard attempt={activeAttempt} />;
  }
  if (activeAttempt) {
    return <ActiveCard me={me} attempt={activeAttempt} />;
  }
  if (certificate) {
    return <CertifiedCard certificate={certificate} />;
  }
  if (cooldownUntil && eligibility.blockedReason === 'COOLDOWN') {
    return <CooldownCard until={cooldownUntil} />;
  }
  return <NoAttemptCard name={me.user.name} />;
}

/** Estado da tentativa: texto simples com um ponto na cor do estado, sem fundo nem borda. */
function Badge({ tone, children }: { tone: 'purple' | 'warn' | 'pass'; children: string }) {
  const dotClass = { purple: 'bg-lilac', warn: 'bg-warn', pass: 'bg-pass' }[tone];
  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-small font-medium whitespace-nowrap text-fg-muted">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dotClass}`} />
      {children}
    </span>
  );
}

function NoAttemptCard({ name }: { name: string }) {
  const t = useTranslations('Dashboard');
  return (
    <section className={`${CARD} flex flex-col items-start gap-4 p-5 sm:p-7`}>
      <Badge tone="purple">{t('none.badge')}</Badge>
      <h2 className="font-title text-title-2 leading-tight font-bold">
        {t('none.title', { name: firstName(name) })}
      </h2>
      <p className="max-w-2xl text-body text-fg-muted">{t('none.body')}</p>
      <Link href="/tracks" className={PRIMARY_BUTTON}>
        {t('none.cta')}
      </Link>
    </section>
  );
}

function ActiveCard({ me, attempt }: { me: Me; attempt: Attempt }) {
  const t = useTranslations('Dashboard');
  const { dateTime } = useDateFormat();
  const remaining = useCountdown(attempt.nextDeadlineAt, me.serverTime);

  const stage: Stage = attempt.currentStage ?? 'THEORY';
  const stageLabel = t(`stages.${stage}`);
  const stageTitle = t(`stageTitles.${stage}`);
  const stageProgress = attempt.stages[STAGE_KEY[stage]];
  const step = stage === 'CHALLENGE' ? attempt.challenge : null;
  const values = {
    name: firstName(me.user.name),
    track: t(`tracks.${attempt.track}`),
    stage: stageLabel,
    hl: (chunks: ReactNode) => <span className="text-lilac">{chunks}</span>,
  };
  const title =
    step?.currentStep != null
      ? t.rich('active.titleStep', { ...values, current: step.currentStep, total: step.totalSteps })
      : t.rich('active.title', values);
  const blockTitle =
    step?.currentStep != null
      ? t('active.stageStep', { stage: stageTitle, current: step.currentStep, total: step.totalSteps })
      : stageTitle;
  const push = step ? lastPushTests(step) : null;
  const pushLine =
    push?.kind === 'running'
      ? t('active.pushRunning')
      : push?.kind === 'tests'
        ? t('active.pushTests', { passed: push.passed, total: push.total })
        : null;
  const theoryScore = attempt.stages.theory.score;
  const repo = attempt.challenge?.repoFullName;
  // A 1ª reprovação da etapa libera refazer (ATT-06): o CTA leva à mesma rota, que oferece refazer.
  const routeStage = STATUS_STAGE_KEY[attempt.status];
  const retry = routeStage !== undefined && attempt.stages[routeStage].state === 'RETRY_AVAILABLE';

  return (
    <div className="flex flex-col gap-5">
      <section className={`${CARD} p-5 sm:p-7`}>
        <div className="flex items-center justify-between gap-4">
          <Badge tone="purple">{t('active.badge')}</Badge>
          <span className="text-caption text-fg-subtle">
            {t('active.startedAt', { date: dateTime(attempt.startedAt) })}
          </span>
        </div>
        <h2 className="mt-5 mb-6 font-title text-title-2 leading-tight font-bold">{title}</h2>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-option border border-card-border bg-option p-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-control bg-purple-tag text-lilac">
              <StageIcon stage={stage} />
            </span>
            <div className="min-w-0">
              <p className="text-small font-bold">{blockTitle}</p>
              {pushLine ? <p className="mt-1 text-caption text-fg-muted">{pushLine}</p> : null}
              {retry ? <p className="mt-1 text-caption text-warn">{t('active.retryNotice')}</p> : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {remaining !== null ? (
              <div className="flex items-center gap-3 text-small text-fg-muted">
                {t('active.timeLeft')}
                <span
                  role="timer"
                  className="rounded-control bg-warn-bg px-3 py-2 font-mono text-small font-bold text-warn"
                >
                  {formatCountdown(remaining)}
                </span>
              </div>
            ) : null}
            <Link href={attemptRoute(attempt.status, attempt.pausedFrom)} className={PRIMARY_BUTTON}>
              {t(retry ? 'active.ctaRetry' : 'active.cta', { stage: stageLabel })}
              <ArrowIcon />
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        <section className={`${CARD} p-5`}>
          <CardTitle icon={<FileIcon />}>{t('active.scoreTitle')}</CardTitle>
          {theoryScore !== null ? (
            <>
              <p className="mt-3 font-title text-title-1 leading-none font-bold">{theoryScore}</p>
              <div className="mt-4 h-1.5 rounded-full bg-chip">
                <div className="h-full rounded-full bg-pass" style={{ width: `${theoryScore}%` }} />
              </div>
            </>
          ) : (
            <p className="mt-3 text-small text-fg-subtle">{t('active.scoreEmpty')}</p>
          )}
        </section>
        <section className={`${CARD} p-5`}>
          <CardTitle icon={<RetryIcon />}>{t('active.triesTitle')}</CardTitle>
          <p className="mt-3 font-title text-title-1 leading-none font-bold">
            {t('active.tries', {
              current: Math.max(1, stageProgress.tryNumber),
              max: stageProgress.maxTries,
            })}
          </p>
          <p className="mt-3 text-caption text-fg-subtle">{t('active.triesHint')}</p>
        </section>
        <section className={`${CARD} p-5`}>
          <CardTitle icon={<BranchIcon />}>{t('active.repoTitle')}</CardTitle>
          {repo ? (
            <>
              <p className="mt-3 font-mono text-code break-all">{repo}</p>
              <a
                href={`https://github.com/${repo}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${SECONDARY_BUTTON} mt-4 h-10`}
              >
                {t('active.openRepo')}
              </a>
            </>
          ) : (
            <p className="mt-3 text-small text-fg-subtle">{t('active.repoEmpty')}</p>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * Testes do último push na etapa atual do desafio. O pipeline é só informativo (CHAL-12): um push
 * depois do prazo é ignorado (CHAL-16), e `NOT_FOUND` ou sem pipeline não mostram nada.
 */
function lastPushTests(
  challenge: NonNullable<Attempt['challenge']>,
): { kind: 'running' } | { kind: 'tests'; passed: number; total: number } | null {
  const push = challenge.lastPush;
  if (!push?.pipeline || push.afterDeadline) return null;
  const { status, steps } = push.pipeline;
  if (status === 'PENDING' || status === 'RUNNING') return { kind: 'running' };
  if (status !== 'COMPLETED') return null;
  const current = steps.find((item) => item.step === challenge.currentStep);
  return current ? { kind: 'tests', passed: current.passed, total: current.total } : null;
}

function CardTitle({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <h3 className="flex items-center gap-2 text-small text-fg-muted">
      <span className="text-lilac">{icon}</span>
      {children}
    </h3>
  );
}

function Icon({ children, className = 'size-4' }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function StageIcon({ stage }: { stage: Stage }) {
  if (stage === 'CHALLENGE') {
    return (
      <Icon className="size-5">
        <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
      </Icon>
    );
  }
  if (stage === 'DEFENSE') {
    return (
      <Icon className="size-5">
        <path d="M21 12a8 8 0 0 1-11.5 7.2L4 20.5l1.3-5A8 8 0 1 1 21 12Z" />
      </Icon>
    );
  }
  return <FileIcon className="size-5" />;
}

function FileIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v5h5" />
    </Icon>
  );
}

function RetryIcon() {
  return (
    <Icon>
      <path d="M21 12a9 9 0 1 1-2.6-6.4" />
      <path d="M21 3v6h-6" />
    </Icon>
  );
}

function BranchIcon() {
  return (
    <Icon>
      <circle cx="6" cy="5" r="2" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="9" r="2" />
      <path d="M6 7v10M18 11c0 4-6 3-12 6" />
    </Icon>
  );
}

function ArrowIcon() {
  return (
    <Icon>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  );
}

function CooldownCard({ until }: { until: string }) {
  const t = useTranslations('Dashboard');
  const { dateTime } = useDateFormat();
  return (
    <section className={`${CARD} flex flex-col items-start gap-4 p-5 sm:p-7`}>
      <Badge tone="warn">{t('cooldown.badge')}</Badge>
      <h2 className="font-title text-title-2 leading-tight font-bold">
        {t('cooldown.title', { date: dateTime(until) })}
      </h2>
      <p className="max-w-2xl text-body text-fg-muted">{t('cooldown.body')}</p>
      <button
        type="button"
        disabled
        className="inline-flex h-12 cursor-not-allowed items-center gap-2 rounded-control bg-option px-6 text-small font-bold text-fg-faint"
      >
        {t('cooldown.cta')}
      </button>
    </section>
  );
}

function CertifiedCard({ certificate }: { certificate: Certificate }) {
  const t = useTranslations('Dashboard');
  const { date } = useDateFormat();
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(certificate.verifyUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className={`${CARD} flex flex-wrap items-center justify-between gap-8 p-5 sm:p-7`}>
      <div className="min-w-0 flex-1 basis-60">
        <Badge tone="pass">{t('certified.badge')}</Badge>
        <h2 className="mt-5 font-title text-title-2 leading-tight font-bold">
          {t('certified.title', { track: t(`tracks.${certificate.track}`) })}
        </h2>
        <p className="mt-3 max-w-xl text-body text-fg-muted">
          {t('certified.body', {
            issued: date(certificate.issuedAt),
            expires: date(certificate.expiresAt),
          })}
        </p>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-caption">
          <div>
            <dt className="text-fg-subtle">{t('certified.code')}</dt>
            <dd className="mt-1 font-mono text-code">{certificate.code}</dd>
          </div>
          <div>
            <dt className="text-fg-subtle">{t('certified.score')}</dt>
            <dd className="mt-1 font-title text-small font-bold">{certificate.finalScore}</dd>
          </div>
          <div>
            <dt className="text-fg-subtle">{t('certified.verify')}</dt>
            <dd className="mt-1 font-mono text-code break-all">{certificate.verifyUrl}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/certificate" className={PRIMARY_BUTTON}>
            {t('certified.view')}
          </Link>
          <button type="button" onClick={copyLink} className={SECONDARY_BUTTON}>
            {copied ? t('certified.copied') : t('certified.copy')}
          </button>
        </div>
      </div>
      <ScoreRing score={certificate.finalScore} label={t('certified.scoreOf')} />
    </section>
  );
}

function ScoreRing({ score, label }: { score: number; label: string }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative size-44 shrink-0" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="9" className="stroke-chip" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(100, Math.max(0, score)) / 100)}
          className="stroke-pass"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-title text-title-1 leading-none font-bold">{score}</span>
        <span className="mt-1 text-caption text-fg-subtle">{label}</span>
      </div>
    </div>
  );
}

function PausedCard({ attempt }: { attempt: Attempt }) {
  const t = useTranslations('Dashboard');
  return (
    <section className={`${CARD} flex flex-col items-start gap-4 p-5 sm:p-7`}>
      <Badge tone="warn">{t('paused.badge')}</Badge>
      <h2 className="font-title text-title-2 leading-tight font-bold">{t('paused.title')}</h2>
      <p className="max-w-2xl text-body text-fg-muted">{t('paused.body')}</p>
      <p className="max-w-2xl rounded-control border border-card-border bg-info p-4 text-small text-info-fg">
        {t('paused.notice')}
      </p>
      <Link href={attemptRoute(attempt.status, attempt.pausedFrom)} className={SECONDARY_BUTTON}>
        {t('paused.cta')}
      </Link>
    </section>
  );
}
