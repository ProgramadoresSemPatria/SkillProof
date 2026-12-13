import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { PRIMARY_BUTTON } from '@/features/challenge/styles';
import { ArrowIcon, Container } from './ui';
import { VerifyDisclosure } from './verify-disclosure';

export function ClosingCta() {
  const t = useTranslations('Home');

  return (
    <section className="pb-24 sm:pb-[120px]">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-10 rounded-[24px] border border-card-border bg-card p-[clamp(1.75rem,6vw,5.5rem)]">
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
            <Link href="/signup" className={PRIMARY_BUTTON}>
              {t('actions.start')}
              <ArrowIcon />
            </Link>
            <VerifyDisclosure label={t('actions.verify')} />
          </div>
        </div>
      </Container>
    </section>
  );
}
