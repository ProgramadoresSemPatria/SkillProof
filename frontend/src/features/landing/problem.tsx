import { useTranslations } from 'next-intl';
import { Container, RuledPoint, SectionLabel } from './ui';

const POINTS = ['ai', 'defense', 'score'] as const;

export function Problem() {
  const t = useTranslations('Home.problem');

  return (
    <section className="py-24 sm:py-40">
      <Container className="flex flex-col gap-10">
        <div data-stagger="" className="flex flex-col gap-10">
          <SectionLabel index="01">{t('label')}</SectionLabel>
          <h2 className="max-w-[1000px] font-display text-[clamp(1.875rem,3.6vw,2.875rem)] leading-[1.2] font-semibold tracking-[-0.015em] text-fg">
            {t('statement')} <span className="text-fg-subtle">{t('statementMuted')}</span>
          </h2>
        </div>
        <div data-stagger="" className="grid gap-10 pt-4 md:grid-cols-3 md:gap-12">
          {POINTS.map((key) => (
            <RuledPoint key={key} title={t(`points.${key}.title`)} body={t(`points.${key}.body`)} />
          ))}
        </div>
      </Container>
    </section>
  );
}
