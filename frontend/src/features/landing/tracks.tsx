import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { GLASS } from '@/components/glass';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { Container, LEAD, SECTION_TITLE, SectionLabel } from './ui';

/** As três roles da spec (ATT-01). A escolha da trilha acontece depois do login, em /tracks. */
const TRACKS = [
  { key: 'ai', name: 'AI Engineer', featured: true, topics: ['rag', 'evals', 'prompting', 'embeddings', 'python'] },
  { key: 'fullStack', name: 'Full Stack Engineer', featured: false, topics: ['typescript', 'node', 'apis', 'validation', 'tests'] },
  { key: 'data', name: 'Data Engineer', featured: false, topics: ['sql', 'etl', 'modeling', 'reprocessing', 'quality'] },
] as const;

export function Tracks() {
  const t = useTranslations('Home.tracks');

  return (
    <section id="trilhas" className="scroll-mt-20 pb-24 sm:pb-40">
      <Container className="flex flex-col gap-12">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div data-stagger="" className="flex flex-col gap-6">
            <SectionLabel index="06">{t('label')}</SectionLabel>
            <h2 className={`max-w-[620px] ${SECTION_TITLE}`}>{t('title')}</h2>
          </div>
          <p className={`max-w-[400px] ${LEAD}`}>{t('lead')}</p>
        </div>
        <ul data-cards="" className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {TRACKS.map((track) => (
            <li key={track.key}>
              <GlassCard {...GLASS} className={`flex h-full flex-col gap-[22px] rounded-card p-7 sm:p-8 ${track.featured ? 'border border-purple' : ''}`}>
                <div className="flex min-h-[26px] items-center justify-between gap-3">
                  <span className="font-mono text-[0.8125rem] text-fg-muted">{t('role')}</span>
                  {track.featured ? (
                    <span className="rounded-full bg-purple-soft px-2.5 py-1 text-caption font-semibold text-lilac">
                      {t('featured')}
                    </span>
                  ) : null}
                </div>
                <h3 className="font-display text-[1.875rem] leading-tight font-semibold tracking-[-0.015em] text-fg">
                  {track.name}
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {track.topics.map((topic) => (
                    <li
                      key={topic}
                      className="rounded-full border border-card-border px-3 py-1.5 text-[0.8125rem] text-fg-muted"
                    >
                      {t(`topics.${track.key}.${topic}`)}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className="mt-auto text-[0.9375rem] font-semibold text-lilac transition-colors hover:text-lilac-soft"
                >
                  {t('cta')}
                  <span className="sr-only">: {track.name}</span>
                  <span aria-hidden="true"> →</span>
                </Link>
              </GlassCard>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
