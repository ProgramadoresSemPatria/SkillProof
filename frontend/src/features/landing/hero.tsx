import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { PRIMARY_BUTTON } from '@/features/challenge/styles';
import type { LandingFacts } from './facts';
import { HeroDefenseFrame } from './frames';
import { ArrowIcon, Container } from './ui';
import { VerifyDisclosure } from './verify-disclosure';

/**
 * Entrada do hero: o texto sobe e aparece em sequência, 100ms entre cada peça; a tela da direita entra por último
 * (`animate-enter-media`, com o próprio atraso), começando antes de o texto terminar. É CSS puro, então roda
 * antes de a página hidratar e o título não espera o JavaScript. Com movimento reduzido, só o fade.
 */
const ENTER = 'animate-enter motion-reduce:animate-fade-in';

export function Hero({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home');

  return (
    <section className="pt-14 sm:pt-20 lg:pt-24">
      <Container className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <div className="flex flex-col gap-7">
          <p className={`${ENTER} text-small text-fg-muted`}>{t('hero.eyebrow')}</p>
          <h1
            className={`${ENTER} font-display text-[clamp(2.75rem,5.4vw,4.75rem)] leading-[1.02] font-semibold tracking-[-0.03em] text-fg [animation-delay:100ms]`}
          >
            {t.rich('hero.title', {
              em: (chunks: ReactNode) => <em className="text-lilac italic">{chunks}</em>,
            })}
          </h1>
          <p className={`${ENTER} max-w-[480px] text-[1.0625rem] leading-[1.65] text-fg-muted [animation-delay:200ms]`}>
            {t('hero.lead')}
          </p>
          {/* `relative z-10`: o campo do código abre por cima da tela ao lado, mesmo com as duas animadas. */}
          <div className={`${ENTER} relative z-10 flex flex-wrap items-start gap-3 pt-1 [animation-delay:300ms]`}>
            <Link href="/signup" className={PRIMARY_BUTTON}>
              {t('actions.start')}
              <ArrowIcon />
            </Link>
            <VerifyDisclosure label={t('actions.verify')} />
          </div>
        </div>
        <div data-scroll="hero-media" className="min-w-0 animate-enter-media motion-reduce:animate-fade-in">
          <HeroDefenseFrame facts={facts} />
        </div>
      </Container>
    </section>
  );
}
