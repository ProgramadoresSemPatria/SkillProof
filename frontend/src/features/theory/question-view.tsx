'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { formatCountdown, useCountdown } from '@/features/dashboard/use-countdown';
import { useIntegrity } from '@/hooks/use-integrity';
import type { Schemas } from '@/lib/api/client';

type TheoryState = Schemas['TheoryState'];
type TheoryQuestion = Schemas['TheoryQuestion'];

/** Espera depois de o tempo zerar antes de pedir o estado, para o servidor já ter vencido a questão. */
const EXPIRE_RELOAD_DELAY_MS = 1000;

const OPTION_LETTERS = 'ABCDEFGH';

const MAP_TONE = {
  closed: 'border-card-border bg-chip text-fg-muted',
  expired: 'border-fail-border bg-fail-bg text-fail',
  current: 'border-purple bg-purple text-white',
  pending: 'border-card-border bg-option text-fg-muted',
} as const;

interface QuestionViewProps {
  state: TheoryState;
  question: TheoryQuestion;
  pending: boolean;
  error: boolean;
  onAnswer: (optionId: string) => void;
  onExpire: () => void;
}

/** Uma questão por vez, sem voltar, com o tempo restante contado pelo relógio do servidor (THEO-02..06). */
export function QuestionView({ state, question, pending, error, onAnswer, onExpire }: QuestionViewProps) {
  const t = useTranslations('Theory');
  const [selected, setSelected] = useState<string | null>(null);
  const seconds = useCountdown(question.deadlineAt, state.serverTime);
  const { questionProps } = useIntegrity({ stage: 'THEORY', questionIndex: question.index });

  const timeUp = seconds === 0;
  useEffect(() => {
    if (!timeUp) {
      return;
    }
    const timer = setTimeout(onExpire, EXPIRE_RELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, [timeUp, onExpire]);

  const progress = (question.index / state.totalQuestions) * 100;

  return (
    <div className="flex flex-col gap-6">
      {state.lastExpiredIndex === null ? null : (
        <div role="status" className="rounded-card border border-warn-border bg-warn-bg p-5">
          <p className="text-small font-bold">{t('question.expired', { index: state.lastExpiredIndex })}</p>
          <p className="mt-1 text-small text-fg-muted">{t('question.expiredNextShort')}</p>
        </div>
      )}

      <header>
        <p className="text-small text-fg-muted">{t('eyebrow')}</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-title text-title-2 leading-tight font-bold">
            {t('question.title', { index: question.index, total: state.totalQuestions })}
          </h1>
          <div className="flex items-center gap-3 text-small text-fg-muted">
            {t('question.timeLabel')}
            <span
              role="timer"
              className="rounded-card border border-warn-border bg-warn-bg px-3 py-1.5 font-title text-body font-bold text-warn tabular-nums"
            >
              {formatCountdown(seconds ?? 0)}
            </span>
          </div>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={state.totalQuestions}
          aria-valuenow={question.index}
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-line"
        >
          <div className="h-full rounded-full bg-purple" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_17rem]">
        <section className="rounded-card border border-card-border bg-card p-7">
          <div {...questionProps}>
            <p className="text-body leading-relaxed">{question.prompt}</p>
            <fieldset className="mt-6 flex flex-col gap-3">
              <legend className="sr-only">{t('question.options')}</legend>
              {question.options.map((option, position) => (
                <label
                  key={option.id}
                  className="flex cursor-pointer items-center gap-4 rounded-card border border-card-border bg-option px-5 py-4 text-small transition-colors has-checked:border-purple has-checked:bg-purple-soft has-focus-visible:outline-2 has-focus-visible:outline-purple"
                >
                  <input
                    type="radio"
                    name={`question-${question.index}`}
                    value={option.id}
                    checked={selected === option.id}
                    onChange={() => setSelected(option.id)}
                    disabled={timeUp || pending}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-control bg-chip text-caption font-bold"
                  >
                    {OPTION_LETTERS[position] ?? position + 1}
                  </span>
                  {option.text}
                </label>
              ))}
            </fieldset>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-prose text-caption text-fg-subtle">{t('question.lockHint')}</p>
            <button
              type="button"
              onClick={() => selected && onAnswer(selected)}
              disabled={!selected || timeUp || pending}
              className="inline-flex h-12 items-center justify-center rounded-control bg-purple px-6 text-small font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {t('question.confirm')}
            </button>
          </div>
          {error ? (
            <p role="alert" className="mt-4 text-small text-fail">
              {t('actionError')}
            </p>
          ) : null}
        </section>

        <QuestionMap state={state} current={question.index} />
      </div>
    </div>
  );
}

function QuestionMap({ state, current }: { state: TheoryState; current: number }) {
  const t = useTranslations('Theory.question.map');
  const numbers = Array.from({ length: state.totalQuestions }, (_, position) => position + 1);

  function kind(number: number) {
    if (number === current) {
      return 'current';
    }
    if (number > current) {
      return 'pending';
    }
    // A API só informa a última expirada. As outras anteriores podem ter sido respondidas ou ter expirado
    // antes, e `answeredCount` não separa as duas coisas, então ficam como encerradas, sem afirmar mais.
    return number === state.lastExpiredIndex ? 'expired' : 'closed';
  }

  return (
    <aside aria-label={t('title')} className="h-fit rounded-card border border-card-border bg-card p-6">
      <h2 className="font-title text-title-3 font-bold">{t('title')}</h2>
      <ol className="mt-4 grid grid-cols-5 gap-2">
        {numbers.map((number) => {
          const status = kind(number);
          return (
            <li
              key={number}
              aria-current={status === 'current' ? 'step' : undefined}
              title={t(status)}
              className={`flex h-9 items-center justify-center rounded-control border text-caption font-bold ${MAP_TONE[status]}`}
            >
              {number}
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-caption text-fg-muted">
        {t('summary', {
          answered: state.answeredCount,
          remaining: state.totalQuestions - state.answeredCount,
        })}
      </p>
      <p className="mt-4 rounded-control bg-info p-4 text-caption text-info-fg">{t('serverNote')}</p>
    </aside>
  );
}
