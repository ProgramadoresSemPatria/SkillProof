type LogoProps = {
  className?: string;
};

/** Só o símbolo (colchetes roxos e check verde); o tamanho vem do `className`. */
export function LogoMark({ className = 'h-[0.9em] w-auto' }: LogoProps) {
  return (
    <svg viewBox="0 0 100 60" className={className} aria-hidden="true" focusable="false">
      <path d="M29 7 6 30l23 23M71 7l23 23-23 23" fill="none" className="stroke-brand-violet" strokeWidth={8} />
      <path d="M31 30l14 14 23-23" fill="none" className="stroke-brand-green" strokeWidth={8} />
    </svg>
  );
}

/**
 * Logo "Código aprovado" (design/exports/12-logo.png, opção C): os colchetes de `</>` em roxo,
 * com um check verde no lugar da barra, e o nome na cor de texto do tema (branco no escuro). O tamanho segue o font-size.
 */
export function Logo({ className = '' }: LogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-[0.35em] font-brand font-semibold tracking-[-0.035em] text-fg ${className}`}
    >
      <LogoMark />
      SkillProof
    </span>
  );
}
