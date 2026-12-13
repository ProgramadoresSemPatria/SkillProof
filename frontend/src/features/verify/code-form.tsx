'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import { PRIMARY_BUTTON } from '@/features/challenge/styles';

/**
 * Aceita o código como a pessoa digita ou cola: qualquer caixa, com espaços, traços de outro tipo ou sem traços, e
 * as letras que o alfabeto do código não tem (O, I, L) trocadas pelos números parecidos.
 */
export function normalizeCode(raw: string): string {
  const compact = raw
    .replace(/[\s\u2010-\u2015_-]+/g, '')
    .toUpperCase()
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  const match = /^SKP([0-9A-Z]{4})([0-9A-Z]{4})$/.exec(compact);
  return match ? `SKP-${match[1]}-${match[2]}` : compact;
}

/** Campo "Conferir": leva a `/verify/<código>`. */
export function CodeForm({ defaultCode = '' }: { defaultCode?: string }) {
  const t = useTranslations('Verify.form');
  const router = useRouter();
  const [code, setCode] = useState(defaultCode);
  const inputId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeCode(code);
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
