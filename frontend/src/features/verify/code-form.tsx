'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import { PRIMARY_BUTTON } from '@/features/challenge/styles';

/** Campo "Conferir": leva a `/verify/<código>`, com o código em maiúsculas e sem espaços. */
export function CodeForm({ defaultCode = '' }: { defaultCode?: string }) {
  const t = useTranslations('Verify.form');
  const router = useRouter();
  const [code, setCode] = useState(defaultCode);
  const inputId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (normalized) {
      router.push(`/verify/${encodeURIComponent(normalized)}`);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
      <label className="sr-only" htmlFor={inputId}>
        {t('label')}
      </label>
      <input
        id={inputId}
        name="code"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        required
        autoComplete="off"
        spellCheck={false}
        placeholder="SKP-XXXX-XXXX"
        className="h-12 min-w-0 rounded-control sm:flex-1 border border-card-border bg-canvas px-4 font-mono text-small text-fg outline-none focus:border-purple"
      />
      <button type="submit" className={PRIMARY_BUTTON}>
        {t('submit')}
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
