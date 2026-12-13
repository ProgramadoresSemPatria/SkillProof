/**
 * Vidro mais transparente que o padrão (0,85 de branco no claro, 0,62 de cinza no escuro): com o padrão o cartão
 * vira uma placa e não se vê o fundo atrás. O claro precisa de bem menos tinta que o escuro, por isso são dois números.
 */
/** Degradê da cor do fundo sob a barra do topo (vai dentro do `<header>`, antes do vidro): o texto que rola por trás some antes de chegar nela. */
export const BAR_SCRIM = 'pointer-events-none absolute inset-x-0 -top-3 -z-10 h-28 bg-linear-to-b from-canvas via-canvas/70 to-transparent';

export const GLASS = { tint: 0.14, blur: 1, optics: { dark: { tint: 0.3 } } } as const;
