import { useTranslations } from 'next-intl';
import { CountUp } from './count-up';
import type { LandingFacts } from './facts';
import { Container, LEAD, RuledPoint, SECTION_TITLE, SectionLabel } from './ui';
import { useFormatDuration } from './use-format-duration';

const PARTS = [
  { key: 'theory', bar: 'bg-lilac' },
  { key: 'challenge', bar: 'bg-purple' },
  { key: 'defense', bar: 'bg-pass' },
] as const;

const RULES = ['chances', 'grace', 'server', 'failure'] as const;

/** Pesos e notas mínimas vêm do GET /v1/config (RES-01, RES-02), como os prazos. */
export function Scoring({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.scoring');
  const formatDuration = useFormatDuration();
  const minimums = { stageMinimum: facts.stageMinimum, finalMinimum: facts.finalMinimum };
  const details = {
    theory: { count: facts.theoryQuestionCount },
    challenge: {},
    defense: { count: facts.defenseQuestionCount },
  };
  const hasCooldown = facts.cooldownSeconds > 0;
  const rules = {
    chances: {
      title: t('rules.chances.title', { tries: facts.maxTriesPerStage }),
      body: t('rules.chances.body', minimums),
    },
    grace: hasCooldown
      ? { title: t('rules.grace.title', { duration: formatDuration(facts.cooldownSeconds) }), body: t('rules.grace.body') }
      : { title: t('rules.grace.titleNone'), body: t('rules.grace.bodyNone') },
    server: { title: t('rules.server.title'), body: t('rules.server.body') },
    failure: { title: t('rules.failure.title'), body: t('rules.failure.body') },
  };

  return (
    <section id="nota" className="scroll-mt-20 border-y border-card-border bg-card/50 py-24 sm:py-[120px]">
      <Container className="flex flex-col gap-14">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div data-stagger="" className="flex flex-col gap-6">
            <SectionLabel index="03">{t('label')}</SectionLabel>
            <h2 className={`max-w-[640px] ${SECTION_TITLE}`}>{t('title')}</h2>
          </div>
          <p className={`max-w-[380px] ${LEAD}`}>{t('lead', minimums)}</p>
        </div>

        {/* As barras ficam na proporção dos pesos. No celular as descrições descem para linhas próprias, com um
            ponto da cor da barra; a partir do md ficam embaixo de cada barra. Ao aparecer, as barras se enchem
            em sequência (`data-bars`), como partes de um total: a cor é uma camada (`data-bar`) atrás do número, que
            não deforma. */}
        <div data-bars="" className="grid grid-cols-[2fr_4fr_4fr] gap-x-2 gap-y-5 md:gap-y-2.5">
          {PARTS.map((part, index) => (
            <div
              key={part.key}
              aria-hidden="true"
              className="relative flex h-14 items-center overflow-hidden rounded-lg px-3 font-mono text-[0.9375rem] font-medium text-canvas sm:px-4"
            >
              <span data-bar="" className={`absolute inset-0 ${part.bar}`} />
              {/* Conta junto com o enchimento da barra: mesma duração, curva e atraso entre uma e outra (`landing-motion.tsx`). */}
              <span className="relative">
                <CountUp value={`${facts.weights[part.key]}%`} duration={900} delay={index * 80} rootMargin="0px 0px -20% 0px" />
              </span>
            </div>
          ))}
          {PARTS.map((part) => (
            <div key={part.key} className="col-span-3 flex flex-col gap-1 md:col-span-1">
              <h3 className="flex items-center gap-2 text-[0.9375rem] font-semibold text-fg">
                <span aria-hidden="true" className={`size-2 rounded-full md:hidden ${part.bar}`} />
                {t(`parts.${part.key}.name`)}
                <span className="font-mono font-normal text-fg-muted md:sr-only">{facts.weights[part.key]}%</span>
              </h3>
              <p className="text-small leading-normal text-fg-muted">{t(`parts.${part.key}.detail`, details[part.key])}</p>
            </div>
          ))}
        </div>

        <div data-stagger="" className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {RULES.map((key) => (
            <RuledPoint key={key} title={rules[key].title} body={rules[key].body} />
          ))}
        </div>
      </Container>
    </section>
  );
}
