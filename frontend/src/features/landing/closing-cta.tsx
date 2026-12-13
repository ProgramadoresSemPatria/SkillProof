import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { GLASS } from '@/components/glass';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { StartButton } from './start-button';
import { ArrowIcon, Container } from './ui';
import { VerifyDisclosure } from './verify-disclosure';

export function ClosingCta() {
  const t = useTranslations('Home');

  return (
    <section className="pb-24 sm:pb-[120px]">
      <Container>
        <GlassCard {...GLASS} className="flex flex-wrap items-end justify-between gap-10 rounded-[24px] p-[clamp(1.75rem,6vw,5.5rem)]">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-5">
            <h2 className="font-display text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1.05] font-semibold tracking-[-0.025em] text-fg">
              {t.rich('cta.title', {
                em: (chunks: ReactNode) => <em className="text-lilac italic">{chunks}</em>,
                br: () => <br />,
              })}
            </h2>
            <p className="max-w-[480px] text-[1.0625rem] leading-[1.65] text-fg-muted">{t('cta.lead')}</p>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <StartButton>
              {t('actions.start')}
              <ArrowIcon />
            </StartButton>
            <VerifyDisclosure label={t('actions.verify')} />
          </div>
        </GlassCard>
      </Container>
    </section>
  );
}
