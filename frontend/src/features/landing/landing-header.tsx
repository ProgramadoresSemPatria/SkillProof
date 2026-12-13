import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/logo';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { ThemeToggle } from '@/components/theme-toggle';
import { HideOnScroll } from './hide-on-scroll';
import { GLASS } from './ui';
import { SectionLink } from './section-link';

/** Âncoras das seções, na ordem da página. Os ids ficam em português, como no design. */
export const SECTION_LINKS = [
  { href: '#como', key: 'how' },
  { href: '#nota', key: 'scoring' },
  { href: '#empresas', key: 'companies' },
  { href: '#trilhas', key: 'tracks' },
] as const;

export function LandingHeader() {
  const t = useTranslations('Home');

  return (
    // Barra flutuante de vidro: `live` repinta o fundo a cada quadro, porque o conteúdo rola por trás dela.
    <HideOnScroll className="sticky top-3 z-40 px-3 sm:px-6">
      <GlassCard {...GLASS} live className="mx-auto max-w-[1200px] rounded-full">
        <div className="mx-auto flex min-h-[60px] w-full items-center gap-6 px-5 sm:px-7">
          <Link href="/" className="shrink-0">
            <Logo className="text-title-3" />
          </Link>
          <nav aria-label={t('nav.label')} className="ml-6 hidden gap-7 text-[0.9375rem] lg:flex">
            {SECTION_LINKS.map((link) => (
              <SectionLink key={link.key} href={link.href} className="text-fg-muted transition-colors hover:text-fg">
                {t(`nav.${link.key}`)}
              </SectionLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-5">
            <ThemeToggle />
            <Link
              href="/login"
              className="text-[0.9375rem] font-medium text-fg transition-colors hover:text-lilac-soft"
            >
              {t('actions.login')}
            </Link>
          </div>
        </div>
      </GlassCard>
    </HideOnScroll>
  );
}
