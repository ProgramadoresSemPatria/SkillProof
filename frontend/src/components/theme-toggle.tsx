'use client';

import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { getTheme, setTheme, subscribeTheme, type Theme } from '@/lib/theme';
import { MoonIcon } from './icons';

// O servidor não sabe o tema salvo: renderiza escuro (o padrão) e o cliente corrige na hidratação.
const serverTheme = (): Theme => 'dark';

/** Alterna entre o modo escuro (ligado) e o claro. A lua identifica o tema e fica fixa; quem muda é a chave. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const t = useTranslations('Theme');
  const theme = useSyncExternalStore(subscribeTheme, getTheme, serverTheme);

  return (
    // O <label> dá o nome acessível à chave, que não recebe `aria-label`; o texto fica só para leitores de tela.
    <label className={`inline-flex items-center gap-2 text-fg-muted ${className}`}>
      <MoonIcon className="size-4" />
      <span className="sr-only">{t('toggle')}</span>
      <Switch
        size="sm"
        label=""
        theme={theme}
        checked={theme === 'dark'}
        onChange={(dark) => setTheme(dark ? 'dark' : 'light')}
        // A cor da chave não aceita variável CSS: é o roxo da marca (--color-brand-violet), igual nos dois temas.
        color="#7c5cff"
      />
    </label>
  );
}
