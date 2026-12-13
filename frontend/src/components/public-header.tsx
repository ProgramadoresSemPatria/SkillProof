import Link from 'next/link';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

type PublicHeaderProps = {
  /** Pergunta ao lado do botão, por exemplo "Já tem conta?". */
  prompt: string;
  actionLabel: string;
  actionHref: string;
};

/** Barra do topo das telas públicas (cadastro, login), sem o menu lateral das telas logadas. */
export function PublicHeader({ prompt, actionLabel, actionHref }: PublicHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-4 sm:px-12">
      <Link href="/">
        <Logo className="text-title-3" />
      </Link>
      <div className="flex items-center gap-4 text-small text-fg-muted">
        <ThemeToggle />
        <span className="hidden sm:inline">{prompt}</span>
        <Link
          href={actionHref}
          className="rounded-control border border-card-border bg-card px-4 py-2.5 font-semibold whitespace-nowrap text-fg transition-colors hover:bg-option"
        >
          {actionLabel}
        </Link>
      </div>
    </header>
  );
}
