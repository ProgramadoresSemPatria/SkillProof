import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/logo';
import { BackToTop } from './back-to-top';
import { SECTION_LINKS } from './landing-header';
import { SectionLink } from './section-link';
import { Container, EYEBROW } from './ui';

const FOOTER_LINK = 'text-[0.9375rem] text-fg-muted transition-colors hover:text-fg';

export function LandingFooter() {
  const t = useTranslations('Home');

  return (
    <footer className="border-t border-card-border pt-16 pb-10">
      <Container className="flex flex-col gap-14">
        <div className="flex flex-wrap justify-between gap-12">
          <div className="flex max-w-[340px] flex-col gap-4">
            <Logo className="text-[1.1875rem]" />
            <p className="text-[0.9375rem] leading-[1.6] text-fg-muted">{t('footer.tagline')}</p>
          </div>
          <nav aria-label={t('footer.navLabel')} className="flex flex-wrap gap-x-[72px] gap-y-10">
            <div className="flex flex-col gap-3">
              <p className={EYEBROW}>{t('footer.product')}</p>
              {SECTION_LINKS.map((link) => (
                <SectionLink key={link.key} href={link.href} className={FOOTER_LINK}>
                  {t(`nav.${link.key}`)}
                </SectionLink>
              ))}
            </div>
            <div className="flex flex-col gap-3">
              <p className={EYEBROW}>{t('footer.account')}</p>
              <Link href="/signup" className={FOOTER_LINK}>
                {t('footer.signup')}
              </Link>
              <Link href="/login" className={FOOTER_LINK}>
                {t('actions.login')}
              </Link>
            </div>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-card-border pt-6 text-small text-fg-muted">
          <span>{t('footer.copyright', { year: new Date().getFullYear() })}</span>
          <BackToTop label={t('footer.top')} />
          <span>{t('footer.motto')}</span>
        </div>
      </Container>
    </footer>
  );
}
