import { useTranslations } from 'next-intl';
import { VerificationFrame } from './frames';
import { Container, LEAD, SECTION_TITLE, SectionLabel } from './ui';

const POINTS = [
  { key: 'link', letter: 'A' },
  { key: 'signature', letter: 'B' },
  { key: 'evidence', letter: 'C' },
] as const;

/**
 * No computador a tela de verificação fica à esquerda; no celular o texto vem primeiro. Mesma linha com tela
 * inclinada do "Como funciona" (`data-feature`), aqui invertida.
 */
export function Companies() {
  const t = useTranslations('Home.companies');

  return (
    <section id="empresas" className="scroll-mt-20 overflow-x-clip py-24 sm:py-40">
      <Container
        data-feature="reverse"
        className="grid items-center gap-12 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:gap-16"
      >
        <div className="order-2 min-w-0 [perspective:1400px] lg:order-1">
          <div data-feature-visual="" data-scroll="verify-media" className="will-change-transform">
            <VerificationFrame />
          </div>
        </div>
        <div data-feature-part="" className="order-1 flex flex-col gap-6 lg:order-2">
          <SectionLabel index="05">{t('label')}</SectionLabel>
          <h2 className={`max-w-[520px] ${SECTION_TITLE}`}>{t('title')}</h2>
          <p className={`max-w-[480px] ${LEAD}`}>{t('lead')}</p>
          <ul className="mt-2">
            {POINTS.map((point) => (
              <li key={point.key} className="flex gap-3.5 border-t border-card-border py-[18px]">
                <span aria-hidden="true" className="pt-[3px] font-mono text-[0.8125rem] text-lilac">
                  {point.letter}
                </span>
                <div>
                  <h3 className="text-body font-semibold text-fg">{t(`points.${point.key}.title`)}</h3>
                  <p className="mt-1 text-[0.9375rem] leading-[1.6] text-fg-muted">{t(`points.${point.key}.body`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
