import { useTranslations } from 'next-intl';
import { GLASS } from '@/components/glass';
import {
  GlassAccordion,
  GlassAccordionClose,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionNext,
  GlassAccordionPrevious,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion';
import type { LandingFacts } from './facts';
import { Container, SECTION_TITLE, SectionLabel } from './ui';

const ITEMS = ['github', 'ai', 'score', 'retry', 'verify', 'oneRole'] as const;
const COLS = 15;
const ROWS = 13;

/** 1 no meio da grade, caindo a 0 na borda (a grade de linhas finas que a documentação do acordeão põe atrás dele). */
const fade = (col: number, row: number) => {
  const distance = Math.hypot((col - (COLS - 1) / 2) / (COLS / 2), (row - (ROWS - 1) / 2) / (ROWS / 2));
  return Math.min(1, Math.max(0, (1 - distance) / 0.45));
};

/** Perguntas e respostas no acordeão do Liquid Glass (pílulas que viram cartão). Os números vêm do /v1/config. */
export function Faq({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.faq');
  const values = { ...facts.weights, stageMinimum: facts.stageMinimum, finalMinimum: facts.finalMinimum };

  return (
    <section id="faq" className="scroll-mt-20 overflow-x-clip pb-24 sm:pb-40">
      <Container className="flex flex-col gap-12">
        <div data-stagger="" className="flex flex-col gap-6">
          <SectionLabel index="07">{t('label')}</SectionLabel>
          <h2 className={`max-w-[620px] ${SECTION_TITLE}`}>{t('title')}</h2>
        </div>
        <GlassAccordion {...GLASS} className="flex h-[34rem] max-w-2xl items-center gap-4 px-4 sm:gap-6">
          <div aria-hidden className="absolute top-1/2 left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(15,40px)]">
            {Array.from({ length: COLS * ROWS }, (_, i) => (
              <span key={i} className="relative size-10" style={{ opacity: fade(i % COLS, Math.floor(i / COLS)) }}>
                <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/10" />
                <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/10" />
              </span>
            ))}
          </div>
          {/* No celular a coluna sumiria a largura das pílulas (que não quebram linha): lá se fecha pelo X. */}
          <div className="flex flex-col gap-5 max-sm:hidden">
            <GlassAccordionPrevious aria-label={t('previous')} />
            <GlassAccordionNext aria-label={t('next')} />
          </div>
          <GlassAccordionList aria-label={t('list')}>
            {ITEMS.map((key) => (
              <GlassAccordionItem key={key} value={key}>
                <GlassAccordionTrigger>{t(`items.${key}.q`)}</GlassAccordionTrigger>
                <GlassAccordionContent>
                  <p>
                    <span className="font-medium">{t(`items.${key}.q`)}</span> {t(`items.${key}.a`, values)}
                  </p>
                </GlassAccordionContent>
              </GlassAccordionItem>
            ))}
          </GlassAccordionList>
          <GlassAccordionClose aria-label={t('close')} className="absolute end-4 top-4" />
        </GlassAccordion>
      </Container>
    </section>
  );
}
