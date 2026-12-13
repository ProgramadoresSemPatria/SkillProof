import type { Metadata } from 'next';
import { JetBrains_Mono, Poppins, Space_Grotesk } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { DemoModeBadge } from '@/components/demo-badge';
import { GithubTabBridge } from '@/components/github-tab-bridge';
import { Toaster } from '@/components/toaster';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import './globals.css';

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' });
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
});
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono' });

export const metadata: Metadata = {
  title: 'SkillProof',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      data-theme="dark"
      // O script do <head> troca o data-theme para o tema salvo antes da hidratação.
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${poppins.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-canvas font-sans text-body text-fg antialiased">
        <NextIntlClientProvider>
          {children}
          <DemoModeBadge />
          <GithubTabBridge />
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
