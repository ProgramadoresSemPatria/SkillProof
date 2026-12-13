import { SECONDARY_BUTTON } from '@/features/challenge/styles';
import { CodeForm } from '@/features/verify/code-form';

/**
 * Não há rota /verify sem código: o botão abre o mesmo campo da página de verificação. Em computador o campo
 * flutua abaixo do botão, alinhado à direita dele para não sair da tela; no celular entra em linha.
 */
export function VerifyDisclosure({ label }: { label: string }) {
  return (
    <details className="relative w-full sm:w-auto">
      <summary className={`${SECONDARY_BUTTON} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        {label}
      </summary>
      <div className="mt-3 w-[26rem] max-w-full sm:absolute sm:top-full sm:right-0 sm:z-10 sm:w-[min(26rem,calc(100vw-4rem))] sm:max-w-none sm:rounded-card sm:border sm:border-card-border sm:bg-card sm:p-4 sm:shadow-lg">
        <CodeForm />
      </div>
    </details>
  );
}
