import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { GlassCard } from '@/components/liquid-glass/glass-card';

/**
 * Vidro mais transparente que o padrão (0,85 de branco no claro, 0,62 de cinza no escuro): com o padrão o cartão
 * vira uma placa e não se vê o fundo atrás. O claro precisa de bem menos tinta que o escuro, por isso são dois números.
 */
export const GLASS = { tint: 0.14, blur: 1, optics: { dark: { tint: 0.3 } } } as const;

/**
 * Peças comuns da landing. Os títulos usam a serifa
 * `font-display` (Fraunces), carregada só em `app/page.tsx`; o resto segue os tokens do app.
 */

/** Título de seção (`h2`): cresce com a largura da janela, de 34px a 52px. */
export const SECTION_TITLE =
  'font-display text-[clamp(2.125rem,4vw,3.25rem)] leading-[1.08] font-semibold tracking-[-0.02em] text-fg';

/** Texto de apoio ao lado ou abaixo do título. */
export const LEAD = 'text-body leading-[1.65] text-fg-muted';

/** Cabeçalho das colunas e rótulos curtos em caixa alta. */
export const EYEBROW = 'text-[0.8125rem] font-medium tracking-[0.08em] uppercase text-fg-muted';

/** Repassa os atributos de `div` (como `data-stagger`) para o movimento ao rolar (`landing-motion.tsx`). */
export function Container({ className = '', children, ...rest }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div {...rest} className={`mx-auto w-full max-w-[1200px] px-6 sm:px-8 ${className}`}>
      {children}
    </div>
  );
}

/** "01 —— O problema": o número é decorativo, quem lê a tela ouve só o nome da seção. */
export function SectionLabel({ index, children }: { index: string; children: ReactNode }) {
  return (
    <p className={`flex items-center gap-3.5 ${EYEBROW}`}>
      <span aria-hidden="true" className="font-mono text-lilac">
        {index}
      </span>
      <span aria-hidden="true" className="h-px w-8 bg-card-border" />
      <span>{children}</span>
    </p>
  );
}

/** Lista com travessão roxo, usada nas três etapas do "Como funciona". */
export function DashList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[0.9375rem] leading-[1.55] text-fg-muted">
          <span aria-hidden="true" className="text-lilac">
            —
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

type ProductFrameProps = {
  title: string;
  /** Etiqueta em mono à direita da barra, como o tempo restante. */
  tag?: ReactNode;
  children: ReactNode;
};

/** Moldura das telas do produto: barra com título e etiqueta, conteúdo abaixo. */
export function ProductFrame({ title, tag, children }: ProductFrameProps) {
  return (
    <GlassCard {...GLASS} role="group" aria-label={title} className="overflow-hidden rounded-card">
      <div className="flex items-center justify-between gap-3 border-b border-card-border px-[18px] py-3">
        <span className="text-[0.8125rem] text-fg-muted">{title}</span>
        {tag ? (
          <span className="shrink-0 rounded-md bg-option px-2 py-[3px] font-mono text-[0.6875rem] whitespace-nowrap text-fg-muted">{tag}</span>
        ) : null}
      </div>
      {children}
    </GlassCard>
  );
}

/** Linha fina com rótulo e corpo, como os três pontos de "O problema" e as regras da pontuação. */
export function RuledPoint({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-2.5 border-t border-card-border pt-5">
      <h3 className="text-body font-semibold text-fg">{title}</h3>
      <p className="text-[0.9375rem] leading-[1.6] text-fg-muted">{body}</p>
    </div>
  );
}

export function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" focusable="false">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
