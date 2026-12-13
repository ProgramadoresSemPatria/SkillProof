import { useTranslations } from 'next-intl';
import { UNLIMITED_SECONDS } from '@/lib/unlimited';
import { CountUp } from './count-up';
import type { LandingFacts } from './facts';
import { Container } from './ui';
import { useFormatDuration } from './use-format-duration';

const STATS = ['stages', 'challenge', 'questions', 'validity'] as const;
type StatKey = (typeof STATS)[number] | 'challengeUnlimited';

/** Faixa de números logo abaixo do hero. O rótulo vem antes no HTML (`dt`) e aparece embaixo. */
export function Stats({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.stats');
  const formatDuration = useFormatDuration();
  /** Valores que dependem do ambiente (DEMO-01); os outros são fixos no texto. */
  const values: Partial<Record<StatKey, Record<string, string | number>>> = {
    challenge: { duration: formatDuration(facts.challengeSeconds, 'short') },
    questions: { count: facts.defenseQuestionCount },
  };

  return (
    <section aria-label={t('label')} className="pt-16 sm:pt-[72px]">
      <Container>
        <dl data-stagger="" className="grid grid-cols-2 gap-x-6 border-y border-card-border lg:grid-cols-4">
          {STATS.map((base) => {
            // Demo sem limite de tempo: em vez de "365 d", que parece um prazo, a faixa diz "sem limite".
            const key: StatKey = base === 'challenge' && facts.challengeSeconds >= UNLIMITED_SECONDS ? 'challengeUnlimited' : base;
            return (
              <div key={base} className="flex flex-col-reverse justify-end gap-1.5 py-7 lg:pr-6">
                <dt className="text-small leading-normal text-fg-muted">{t(`${key}.label`)}</dt>
                <dd className="font-display text-[2.5rem] leading-tight font-semibold tracking-[-0.02em] text-fg">
                  <CountUp value={t(`${key}.value`, values[key])} />
                </dd>
              </div>
            );
          })}
        </dl>
      </Container>
    </section>
  );
}
