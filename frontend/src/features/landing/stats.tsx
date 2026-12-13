import { useTranslations } from 'next-intl';
import type { LandingFacts } from './facts';
import { Container } from './ui';
import { useFormatDuration } from './use-format-duration';

const STATS = ['stages', 'challenge', 'questions', 'validity'] as const;

/** Faixa de números logo abaixo do hero. O rótulo vem antes no HTML (`dt`) e aparece embaixo. */
export function Stats({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.stats');
  const formatDuration = useFormatDuration();
  /** Valores que dependem do ambiente (DEMO-01); os outros são fixos no texto. */
  const values: Partial<Record<(typeof STATS)[number], Record<string, string | number>>> = {
    challenge: { duration: formatDuration(facts.challengeSeconds, 'short') },
    questions: { count: facts.defenseQuestionCount },
  };

  return (
    <section aria-label={t('label')} className="pt-16 sm:pt-[72px]">
      <Container>
        <dl data-stagger="" className="grid grid-cols-2 gap-x-6 border-y border-card-border lg:grid-cols-4">
          {STATS.map((key) => (
            <div key={key} className="flex flex-col-reverse justify-end gap-1.5 py-7 lg:pr-6">
              <dt className="text-small leading-normal text-fg-muted">{t(`${key}.label`)}</dt>
              <dd className="font-display text-[2.5rem] leading-tight font-semibold tracking-[-0.02em] text-fg">
                {t(`${key}.value`, values[key])}
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
