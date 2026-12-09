import { useTranslations } from 'next-intl';
import { isDemoMode } from '@/lib/config';

/** Pílula "Modo demo" fixa no canto inferior direito (DEMO-02). */
export function DemoBadge() {
  const t = useTranslations('Demo');

  return (
    <p
      title={t('hint')}
      className="fixed right-4 bottom-4 z-50 inline-flex items-center gap-2 rounded-full border border-warn-border bg-warn-bg px-3 py-1.5 text-small font-semibold text-warn shadow-lg"
    >
      <span aria-hidden="true" className="size-2 rounded-full bg-warn" />
      {t('badge')}
    </p>
  );
}

/** Mostra o selo só quando a API está em modo demo. */
export async function DemoModeBadge() {
  return (await isDemoMode()) ? <DemoBadge /> : null;
}
