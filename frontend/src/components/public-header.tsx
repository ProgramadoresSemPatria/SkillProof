import Link from 'next/link';
import { GLASS } from './glass';
import { GlassCard } from './liquid-glass/glass-card';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

type PublicHeaderProps = {
  /** Pergunta ao lado do botão, por exemplo "Já tem conta?". */
  prompt: string;
  actionLabel: string;
  actionHref: string;
};

/** Barra de vidro do topo das telas públicas (cadastro, login), igual à das telas logadas e sem o menu lateral. */
export function PublicHeader({ prompt, actionLabel, actionHref }: PublicHeaderProps) {
  return (
    <header className="sticky top-3 z-30 px-3 pt-3 sm:px-6">
      <GlassCard {...GLASS} live className="mx-auto max-w-[1200px] rounded-full">
        <div className="flex min-h-[60px] items-center justify-between gap-4 px-5 sm:px-7">
          <Link href="/">
            <Logo className="text-title-3" />
          </Link>
          <div className="flex items-center gap-4 text-small text-fg-muted">
            <ThemeToggle />
            <span className="hidden sm:inline">{prompt}</span>
            <Link
              href={actionHref}
              className="rounded-full border border-card-border bg-fg/5 px-4 py-2.5 font-semibold whitespace-nowrap text-fg transition-colors hover:bg-fg/10"
            >
              {actionLabel}
            </Link>
          </div>
        </div>
      </GlassCard>
    </header>
  );
}
