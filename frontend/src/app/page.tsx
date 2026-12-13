import type { Metadata } from 'next';
import { Fraunces } from 'next/font/google';
import { getTranslations } from 'next-intl/server';
import { getPublicConfig } from '@/lib/config';
import { ClosingCta } from '@/features/landing/closing-cta';
import { Faq } from '@/features/landing/faq';
import { Companies } from '@/features/landing/companies';
import { toLandingFacts } from '@/features/landing/facts';
import { Hero } from '@/features/landing/hero';
import { HowItWorks } from '@/features/landing/how-it-works';
import { Integrity } from '@/features/landing/integrity';
import { LandingAura } from '@/features/landing/landing-aura';
import { LandingFooter } from '@/features/landing/landing-footer';
import { LandingHeader } from '@/features/landing/landing-header';
import { LandingMotion } from '@/features/landing/landing-motion';
import { Problem } from '@/features/landing/problem';
import { Scoring } from '@/features/landing/scoring';
import { Stats } from '@/features/landing/stats';
import { Tracks } from '@/features/landing/tracks';

// Serifa dos títulos, só da landing: carregada aqui e não no layout, para as outras telas não baixarem a fonte.
// Variável, com o eixo de tamanho óptico (`opsz`) do design; a variável CSS vale dentro do contêiner abaixo.
// O `LandingMotion` é esse contêiner e liga o movimento ao rolar; as seções continuam renderizadas no servidor.
const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-fraunces',
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Home.meta');
  return { title: t('title'), description: t('description') };
}

/**
 * Os números da página (prazos, contagens, pesos e notas mínimas) vêm do GET /v1/config, que aplica o
 * `DEMO_MODE` (DEMO-01). Sem a API, ficam os valores oficiais da spec.
 */
export default async function HomePage() {
  const facts = toLandingFacts(await getPublicConfig());

  return (
    <LandingMotion className={`relative isolate ${fraunces.variable}`}>
      <LandingAura />
      <LandingHeader />
      <main>
        <Hero facts={facts} />
        <Stats facts={facts} />
        <Problem />
        <HowItWorks facts={facts} />
        <Scoring facts={facts} />
        <Integrity />
        <Companies />
        <Tracks />
        <Faq facts={facts} />
        <ClosingCta />
      </main>
      <LandingFooter />
    </LandingMotion>
  );
}
