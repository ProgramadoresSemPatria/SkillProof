import { useTranslations } from 'next-intl';
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion';
import type { LandingFacts } from './facts';
import { Container, SECTION_TITLE, SectionLabel } from './ui';

const ITEMS = ['github', 'ai', 'score', 'retry', 'verify', 'oneRole'] as const;

/** Perguntas e respostas no acordeão `tiles` do Liquid Glass (a variante feita para Q&A). Os números vêm do /v1/config. */
export function Faq({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.faq');
  const values = {
    ...facts.weights,
    stageMinimum: facts.stageMinimum,
    finalMinimum: facts.finalMinimum,
  };

  return (
    <section id="faq" className="scroll-mt-20 pb-24 sm:pb-40">
      <Container className="flex flex-col gap-12">
        <div data-stagger="" className="flex flex-col gap-6">
          <SectionLabel index="07">{t('label')}</SectionLabel>
          <h2 className={`max-w-[620px] ${SECTION_TITLE}`}>{t('title')}</h2>
        </div>
        <GlassAccordion variant="tiles" tint={0.3} blur={1} className="w-full max-w-3xl">
          {ITEMS.map((key) => (
            <GlassAccordionItem key={key} value={key}>
              <GlassAccordionTrigger>{t(`items.${key}.q`)}</GlassAccordionTrigger>
              <GlassAccordionContent>
                <p>{t(`items.${key}.a`, values)}</p>
              </GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordion>
      </Container>
    </section>
  );
}
