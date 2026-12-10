'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';

type Me = Schemas['Me'];
type Track = Schemas['Track'];

const TRACKS: readonly Track[] = ['AI_ENGINEER', 'FULL_STACK', 'DATA_ENGINEER'];

/** A API recusa a criação (ATT-02, ATT-03, ATT-05); o dashboard já sabe mostrar cada caso. */
const BLOCKED_CODES = new Set(['ATTEMPT_ALREADY_ACTIVE', 'COOLDOWN_ACTIVE', 'ALREADY_CERTIFIED']);

/** Início do OAuth do GitHub (GH-01): navegação do navegador, não `fetch`; o Next repassa `/api` à API. */
const GITHUB_CONNECT_HREF = '/api/v1/github/connect';

/** Quando a API recusa a criação, o dashboard já sabe mostrar cada caso. */
const DASHBOARD_HREF = '/dashboard';

/** A tentativa nasce na teoria (ATT-01). */
const THEORY_HREF = '/attempt/theory';

const STEPS = ['theory', 'challenge', 'defense', 'certificate'] as const;

/** Busca `/v1/me`, deixa escolher a trilha e cria a tentativa (ATT-01, GH-03, GH-04, CHAL-01). */
export function Tracks() {
  const t = useTranslations('Tracks');
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState(false);
  const [track, setTrack] = useState<Track>('AI_ENGINEER');
  const [pending, setPending] = useState(false);
  const [startError, setStartError] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await browserApi().GET('/v1/me');
      if (data) {
        setMe(data);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos dados da tela
    void load();
  }, [load]);

  const blocked = me !== null && !me.eligibility.canStart;
  useEffect(() => {
    if (blocked) {
      router.replace(DASHBOARD_HREF);
    }
  }, [blocked, router]);

  async function start() {
    if (pending) {
      return;
    }
    setPending(true);
    setStartError(false);
    try {
      const { response, error } = await browserApi().POST('/v1/attempts', { body: { track } });
      if (response.ok) {
        router.push(THEORY_HREF);
        return;
      }
      if (error?.code && BLOCKED_CODES.has(error.code)) {
        router.replace(DASHBOARD_HREF);
        return;
      }
    } catch {
      // cai na mensagem genérica abaixo
    }
    setStartError(true);
    setPending(false);
  }

  if (failed) {
    return (
      <div role="alert" className="flex items-center gap-4 text-small text-fail">
        {t('loadError')}
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-control border border-card-border px-4 py-2 font-semibold text-fg hover:bg-option"
        >
          {t('retry')}
        </button>
      </div>
    );
  }

  if (!me || blocked) {
    return (
      <p role="status" className="text-small text-fg-muted">
        {t('loading')}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="grid gap-5 md:grid-cols-3">
        <legend className="sr-only">{t('legend')}</legend>
        {TRACKS.map((value) => (
          <label
            key={value}
            className="flex cursor-pointer flex-col gap-3 rounded-card border border-card-border bg-card p-6 transition-colors has-checked:border-purple has-checked:bg-purple-soft has-focus-visible:outline-2 has-focus-visible:outline-purple"
          >
            <input
              type="radio"
              name="track"
              value={value}
              checked={track === value}
              onChange={() => setTrack(value)}
              className="sr-only"
            />
            <span className="font-title text-title-3 leading-tight font-bold">
              {t(`options.${value}.name`)}
            </span>
            <span className="w-fit rounded-control bg-purple-tag px-2.5 py-1 text-caption font-semibold text-lilac-soft">
              {t(`options.${value}.stack`)}
            </span>
            <span className="text-small text-fg-muted">{t(`options.${value}.description`)}</span>
          </label>
        ))}
      </fieldset>

      {me.github ? null : (
        <section
          aria-labelledby="tracks-github-title"
          className="rounded-card border border-warn-border bg-warn-bg p-5"
        >
          <h2 id="tracks-github-title" className="text-small font-bold">
            {t('github.title')}
          </h2>
          <p className="mt-1 text-small text-fg-muted">{t('github.body')}</p>
          <a
            href={GITHUB_CONNECT_HREF}
            className="mt-3 inline-flex h-10 items-center rounded-control border border-card-border bg-canvas px-4 text-small font-bold transition-colors hover:bg-option"
          >
            {t('github.connect')}
          </a>
        </section>
      )}

      <section aria-labelledby="tracks-how-title" className="rounded-card border border-card-border bg-card p-6">
        <h2 id="tracks-how-title" className="font-title text-title-3 font-bold">
          {t('how.title')}
        </h2>
        <ol className="mt-4 grid gap-6 md:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-control bg-purple-tag text-caption font-bold text-lilac-soft"
              >
                {index + 1}
              </span>
              <div>
                <p className="text-small font-bold">{t(`how.${step}.title`)}</p>
                <p className="mt-1 text-caption text-fg-muted">{t(`how.${step}.body`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-prose text-caption text-fg-subtle">{t('hint')}</p>
        <button
          type="button"
          onClick={() => void start()}
          disabled={pending}
          className="inline-flex h-12 items-center justify-center rounded-control bg-purple px-6 text-small font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {t('start')}
        </button>
      </div>

      {startError ? (
        <p role="alert" className="text-small text-fail">
          {t('startError')}
        </p>
      ) : null}
    </div>
  );
}
