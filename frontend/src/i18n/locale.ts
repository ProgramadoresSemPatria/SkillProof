export const locales = ['pt', 'en'] as const;
export type Locale = (typeof locales)[number];

/**
 * Escolhe o idioma pelo idioma preferido do navegador (maior peso `q` do
 * `Accept-Language`): `pt` quando ele começa com `pt`, senão `en` (I18N-01, I18N-02).
 */
export function resolveLocale(acceptLanguage: string | null): Locale {
  const preferred = (acceptLanguage ?? '')
    .split(',')
    .map((entry, index) => {
      const [tag = '', ...params] = entry.trim().split(';');
      const qParam = params.find((param) => param.trim().startsWith('q='));
      const q = qParam ? Number(qParam.trim().slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), q: Number.isNaN(q) ? 0 : q, index };
    })
    .filter((entry) => entry.tag !== '' && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)[0];

  return preferred?.tag.startsWith('pt') ? 'pt' : 'en';
}
