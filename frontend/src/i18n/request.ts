import { getRequestConfig } from 'next-intl/server';
import { headers } from 'next/headers';
import { resolveLocale } from './locale';
import { getMessages } from './messages';

export default getRequestConfig(async () => {
  const locale = resolveLocale((await headers()).get('accept-language'));
  return { locale, messages: await getMessages(locale) };
});
