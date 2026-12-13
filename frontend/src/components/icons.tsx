/**
 * Ícones de traço compartilhados: o aviso do selo "Abaixo do mínimo" e o "refazer" das telas de
 * resultado de etapa (13-06), e o abrir/fechar do menu das molduras no celular.
 */

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const;

export function WarningIcon({ className = 'size-3.5' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

export function RedoIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <path d="M21 12a9 9 0 1 1-2.6-6.4" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

export function MenuIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function CloseIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function LogoutIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" />
    </svg>
  );
}

export function AlertCircleIcon({ className = 'size-[18px]' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}

export function CheckCircleIcon({ className = 'size-[18px]' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  );
}

export function AwardIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <circle cx="12" cy="9" r="5" />
      <path d="m9 13.5-1.5 7L12 18l4.5 2.5-1.5-7" />
    </svg>
  );
}

export function MoonIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}
