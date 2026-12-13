import { useTranslations } from 'next-intl';
import { durationParts } from './facts';

/**
 * Formata um tempo em segundos no idioma da página: `long` para frases ("3 minutos", "1 hora") e `short` para
 * números de destaque ("1 h", "5 min"). Funciona em componente de servidor, como o resto da landing.
 */
export function useFormatDuration() {
  const t = useTranslations('Home.duration');
  return (seconds: number, style: 'long' | 'short' = 'long') => {
    const { unit, count } = durationParts(seconds);
    return t(`${style}.${unit}`, { count });
  };
}
