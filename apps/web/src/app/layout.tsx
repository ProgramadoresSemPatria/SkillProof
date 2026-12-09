import type { Metadata } from 'next';
import { Fraunces, JetBrains_Mono, Poppins, Public_Sans } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces' });
const publicSans = Public_Sans({ subsets: ['latin'], variable: '--font-public-sans' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono' });
const poppins = Poppins({ subsets: ['latin'], weight: '600', variable: '--font-poppins' });

export const metadata: Metadata = {
  title: 'SkillProof',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${fraunces.variable} ${publicSans.variable} ${jetbrainsMono.variable} ${poppins.variable}`}
    >
      <body className="bg-ink font-sans text-body text-paper antialiased">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
