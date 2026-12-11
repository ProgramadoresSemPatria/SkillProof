import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Logo } from '@/components/logo';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/features/challenge/styles';
import { CodeForm } from '@/features/verify/code-form';

export default function HomePage() {
  const t = useTranslations('Home');

  return (
    // Em computador a página ocupa a altura da janela, sem rolar: o espaçamento e o título acompanham a altura
    // (`vh`). `min-h-dvh`, e não `h-dvh`, para que uma janela muito baixa role em vez de cortar o conteúdo.
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-6 py-12 sm:px-16 sm:py-[clamp(1.5rem,5vh,5rem)]">
      <Logo className="text-title-3" />
      <div className="mt-12 sm:my-auto sm:mt-0 sm:py-8">
        <h1 className="max-w-3xl font-title text-title-1 font-bold sm:text-[clamp(2.25rem,8vh,3.75rem)] sm:leading-[1.15]">
          {t('title')}
        </h1>
        <p className="mt-8 max-w-2xl text-fg-muted sm:mt-[clamp(1rem,3vh,2rem)]">{t('lead')}</p>
        <div className="mt-10 flex flex-wrap items-start gap-3 sm:mt-[clamp(1.5rem,4vh,2.5rem)]">
          <Link href="/signup" className={PRIMARY_BUTTON}>
            {t('actions.signup')}
            <span aria-hidden="true">→</span>
          </Link>
          <Link href="/login" className={SECONDARY_BUTTON}>
            {t('actions.login')}
          </Link>
          {/* Não há rota /verify sem código: o botão abre o mesmo campo da página de verificação. Em computador o
              campo flutua abaixo do botão, para não aumentar a página; no celular continua em linha. */}
          <details className="relative w-full sm:w-auto">
            <summary className={`${SECONDARY_BUTTON} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              {t('actions.verify')}
            </summary>
            <div className="mt-3 w-[26rem] max-w-full sm:absolute sm:top-full sm:left-0 sm:z-10 sm:w-[min(26rem,calc(100vw-4rem))] sm:max-w-none sm:rounded-card sm:border sm:border-card-border sm:bg-card sm:p-4 sm:shadow-lg">
              <CodeForm />
            </div>
          </details>
        </div>
      </div>
    </main>
  );
}
