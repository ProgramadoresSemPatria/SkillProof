/**
 * Vidro mais transparente que o padrão (0,85 de branco no claro, 0,62 de cinza no escuro): com o padrão o cartão
 * vira uma placa e não se vê o fundo atrás. O claro precisa de bem menos tinta que o escuro, por isso são dois números.
 */
export const GLASS = { tint: 0.14, blur: 1, optics: { dark: { tint: 0.3 } } } as const;
