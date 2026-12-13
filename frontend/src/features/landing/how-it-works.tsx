import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { LandingFacts } from './facts';
import { ChallengeFrame, DefenseRubricFrame, TheoryFrame } from './frames';
import { Container, DashList, LEAD, SECTION_TITLE, SectionLabel } from './ui';
import { useFormatDuration } from './use-format-duration';


/**
 * Uma linha por etapa, alternando o lado da tela. A tela fica dentro de um contêiner com perspectiva, para a
 * inclinação 3D do movimento ao rolar (`landing-motion.tsx`) ter profundidade. `overflow-x-clip` corta a tela
 * inclinada que passaria da borda da janela, sem criar rolagem lateral.
 */
export function HowItWorks({ facts }: { facts: LandingFacts }) {
  const t = useTranslations('Home.how');
  const formatDuration = useFormatDuration();

  // Contagens e prazos vêm do GET /v1/config, para valerem também no modo demo (DEMO-01).
  const steps: {
    key: keyof LandingFacts['weights'];
    body: Record<string, string | number>;
    bullets: { key: string; values?: Record<string, string | number> }[];
    frame: ReactNode;
  }[] = [
    {
      key: 'theory',
      body: { count: facts.theoryQuestionCount },
      bullets: [
        { key: 'time', values: { duration: formatDuration(facts.theoryQuestionSeconds) } },
        { key: 'key' },
        { key: 'reload' },
      ],
      frame: <TheoryFrame facts={facts} />,
    },
    {
      key: 'challenge',
      body: { steps: facts.challengeSteps, duration: formatDuration(facts.challengeSeconds) },
      bullets: [{ key: 'grade' }, { key: 'files' }, { key: 'seed' }],
      frame: <ChallengeFrame facts={facts} />,
    },
    {
      key: 'defense',
      body: {},
      bullets: [
        {
          key: 'time',
          values: { count: facts.defenseQuestionCount, duration: formatDuration(facts.defenseAnswerSeconds) },
        },
        { key: 'paste' },
        { key: 'content' },
      ],
      frame: <DefenseRubricFrame />,
    },
  ];

  return (
    <section id="como" className="scroll-mt-20 overflow-x-clip pb-24 sm:pb-[120px]">
      <Container className="flex flex-col gap-16 lg:gap-24">
        <div data-stagger="" className="flex flex-col gap-6">
          <SectionLabel index="02">{t('label')}</SectionLabel>
          <h2 className={`max-w-[760px] ${SECTION_TITLE}`}>{t('title')}</h2>
        </div>
        <div className="flex flex-col gap-24 lg:gap-40">
          {steps.map((step, index) => {
            const reverse = index % 2 === 1;
            return (
              <article
                key={step.key}
                data-feature={reverse ? 'reverse' : 'normal'}
                data-scroll="step"
                className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20"
              >
                <div data-feature-part="" className={`flex max-w-[460px] flex-col gap-5 ${reverse ? 'lg:order-2' : ''}`}>
                  <p className="flex items-baseline gap-4">
                    <span aria-hidden="true" className="font-mono text-small text-lilac">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[0.8125rem] text-fg-muted">
                      {t('weight', { percent: facts.weights[step.key] })}
                    </span>
                  </p>
                  <h3 className="font-display text-[2.25rem] leading-[1.1] font-semibold tracking-[-0.015em] text-fg">
                    {t(`${step.key}.title`)}
                  </h3>
                  <p className={LEAD}>{t(`${step.key}.body`, step.body)}</p>
                  <DashList items={step.bullets.map((bullet) => t(`${step.key}.bullets.${bullet.key}`, bullet.values))} />
                </div>
                <div className={`min-w-0 [perspective:1400px] ${reverse ? 'lg:order-1' : ''}`}>
                  <div data-feature-visual="" data-scroll="step-media" className="will-change-transform">
                    {step.frame}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
