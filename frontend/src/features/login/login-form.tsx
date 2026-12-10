'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useState } from 'react';
import { browserApi } from '@/lib/api/browser';
import type { Schemas } from '@/lib/api/client';

const INPUT_CLASS =
  'h-11 w-full rounded-control border border-card-border bg-canvas px-4 text-small text-fg outline-none transition-colors placeholder:text-fg-faint focus:border-purple disabled:opacity-60';

type Translate = ReturnType<typeof useTranslations<'Login'>>;

/** Lê o `lockedUntil` do 423; devolve `null` quando falta ou não é uma data válida. */
function lockedUntilOf(problem: Schemas['Problem'] | undefined): Date | null {
  const raw = problem?.details?.lockedUntil;
  const date = typeof raw === 'string' ? new Date(raw) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

/** Traduz o código de erro da API em mensagem; a tradução fica no web. */
function describeError(problem: Schemas['Problem'] | undefined, t: Translate): string {
  switch (problem?.code) {
    case 'INVALID_CREDENTIALS':
      return t('errors.invalidCredentials');
    case 'VALIDATION_FAILED':
      return t('errors.invalidField');
    default:
      return t('errors.generic');
  }
}

/** Formulário de login (AUTH-05) com o estado de bloqueio por 5 senhas erradas (AUTH-06). */
export function LoginForm({ next }: { next: string }) {
  const t = useTranslations('Login');
  const locale = useLocale();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<Date | null>(null);

  // Reabilita o formulário sozinho na hora da liberação; a API continua decidindo (423 de novo).
  useEffect(() => {
    if (!lockedUntil) {
      return;
    }
    const remaining = Math.max(0, lockedUntil.getTime() - Date.now());
    const timer = setTimeout(() => setLockedUntil(null), remaining);
    return () => clearTimeout(timer);
  }, [lockedUntil]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || lockedUntil) {
      return;
    }
    const data = new FormData(event.currentTarget);

    setPending(true);
    setFormError(null);
    try {
      const { response, error } = await browserApi().POST('/v1/auth/login', {
        body: {
          email: String(data.get('email') ?? ''),
          password: String(data.get('password') ?? ''),
        },
      });
      if (response.ok) {
        router.push(next);
        return;
      }
      const until = error?.code === 'LOGIN_LOCKED' ? lockedUntilOf(error) : null;
      if (until) {
        setLockedUntil(until);
      } else {
        setFormError(describeError(error, t));
      }
    } catch {
      setFormError(t('errors.generic'));
    }
    setPending(false);
  }

  const locked = lockedUntil !== null;
  const time = lockedUntil
    ? new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(lockedUntil)
    : '';

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {locked ? (
        <div
          role="alert"
          className="flex gap-3.5 rounded-control border border-fail-border bg-fail-bg p-[1.125rem]"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-fail-border text-fail">
            <LockIcon className="size-4" />
          </span>
          <div>
            <p className="text-small font-bold">{t('locked.title')}</p>
            <p className="mt-1.5 text-[0.8125rem] leading-5 text-fg-muted">
              {t('locked.body', { time })}
            </p>
          </div>
        </div>
      ) : null}

      {!locked && formError ? (
        <p role="alert" className="text-small text-fail">
          {formError}
        </p>
      ) : null}

      {(
        [
          { name: 'email', type: 'email', autoComplete: 'email' },
          { name: 'password', type: 'password', autoComplete: 'current-password' },
        ] as const
      ).map(({ name, type, autoComplete }) => (
        <div key={name} className="flex flex-col gap-2">
          <label htmlFor={`login-${name}`} className="text-caption font-semibold text-fg-muted">
            {t(name)}
          </label>
          <input
            id={`login-${name}`}
            name={name}
            type={type}
            autoComplete={autoComplete}
            className={INPUT_CLASS}
          />
        </div>
      ))}

      <button
        type="submit"
        disabled={pending || locked}
        data-locked={locked ? '' : undefined}
        className="flex h-12 items-center justify-center gap-2 rounded-control bg-purple px-4 text-small font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 data-[locked]:bg-option data-[locked]:text-fg-faint data-[locked]:opacity-100"
      >
        {locked ? <LockIcon className="size-4" /> : null}
        {pending ? t('submitting') : t('submit')}
      </button>

      <p className="text-center text-small text-fg-muted">
        {t('noAccount')}{' '}
        <Link href="/signup" className="inline-block py-2 font-semibold text-lilac">
          {t('signup')}
        </Link>
      </p>
    </form>
  );
}

function LockIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
