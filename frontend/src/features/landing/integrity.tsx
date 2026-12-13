import { useTranslations } from 'next-intl';
import { GLASS } from '@/components/glass';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { Container, EYEBROW, LEAD, SECTION_TITLE, SectionLabel } from './ui';

const ROWS = ['forge', 'tamper', 'hardcode', 'understand', 'copy', 'certificate'] as const;

/**
 * "Tentativa × O que impede". É uma lista de pares (`dl`) e não uma `table`: no celular cada par vira um bloco,
 * sem rolagem lateral. O cabeçalho das colunas é só visual.
 */
export function Integrity() {
  const t = useTranslations('Home.integrity');

  return (
    <section className="pt-24 sm:pt-40">
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-16">
        <div data-stagger="" className="flex flex-col gap-6">
          <SectionLabel index="04">{t('label')}</SectionLabel>
          <h2 className={SECTION_TITLE}>{t('title')}</h2>
          <p className={LEAD}>{t('lead')}</p>
        </div>
        <GlassCard {...GLASS} role="group" aria-label={t('label')} className="min-w-0 rounded-card p-6 sm:p-8">
          <div aria-hidden="true" className={`hidden pb-3.5 sm:grid sm:grid-cols-[36%_1fr] sm:gap-6 ${EYEBROW}`}>
            <span>{t('columns.attempt')}</span>
            <span>{t('columns.barrier')}</span>
          </div>
          <dl data-stagger="">
            {ROWS.map((key) => (
              <div
                key={key}
                className="grid gap-2 border-t border-card-border py-[22px] sm:grid-cols-[36%_1fr] sm:gap-6"
              >
                <dt className="text-body font-medium text-fg">{t(`rows.${key}.attempt`)}</dt>
                <dd className="text-[0.9375rem] leading-[1.6] text-fg-muted">{t(`rows.${key}.barrier`)}</dd>
              </div>
            ))}
          </dl>
        </GlassCard>
      </Container>
    </section>
  );
}
