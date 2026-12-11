import { toast } from 'sonner';
import { AlertCircleIcon, CheckCircleIcon } from '@/components/icons';

/** `id` fixo: repetir a mesma falha troca o toast em vez de empilhar vários iguais. */
const ACTION_RESULT_ID = 'action-result';

/**
 * Cartão neutro do app com o ícone num chip e o título na cor do estado (opção C1 do design de toasts).
 * `unstyled` desliga o visual padrão do Sonner; as classes usam os tokens de cor do projeto.
 */
const CARD_CLASSES = {
  toast: 'flex w-full items-center font-sans gap-3 rounded-card border border-card-border bg-card p-3.5 shadow-lg',
  icon: 'flex size-9 shrink-0 items-center justify-center rounded-control border',
  content: 'min-w-0 flex-1',
  title: 'text-small font-semibold',
  description: 'mt-0.5 text-small font-normal text-fg-muted!',
  closeButton:
    'static! order-last flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-control border-0! bg-transparent! text-fg-subtle transform-none! hover:text-fg',
} as const;

const VARIANT_CLASSES = {
  error: { icon: 'border-fail-border bg-fail-bg text-fail', title: 'text-fail' },
  success: { icon: 'border-pass-border bg-pass-bg text-pass', title: 'text-pass' },
} as const;

function classNamesFor(variant: keyof typeof VARIANT_CLASSES) {
  return {
    ...CARD_CLASSES,
    icon: `${CARD_CLASSES.icon} ${VARIANT_CLASSES[variant].icon}`,
    title: `${CARD_CLASSES.title} ${VARIANT_CLASSES[variant].title}`,
  };
}

/**
 * Separa a 1ª frase (o título, na cor do estado) do resto (a descrição, em cinza). Os textos do app já vêm
 * assim ("Não foi possível iniciar a trilha. Tente novamente."); sem 2ª frase, o toast fica só com o título.
 */
export function splitMessage(message: string): { title: string; description?: string } {
  const match = /^(.+?[.!?])\s+(\S[\s\S]*)$/.exec(message);
  const title = match?.[1];
  const description = match?.[2];
  return title && description ? { title, description } : { title: message };
}

/** Erro de uma ação do usuário (iniciar, enviar, refazer…): aparece como toast, não dentro da tela. */
export function notifyError(message: string) {
  const { title, description } = splitMessage(message);
  toast.error(title, {
    id: ACTION_RESULT_ID,
    description,
    unstyled: true,
    icon: <AlertCircleIcon />,
    classNames: classNamesFor('error'),
  });
}

/** Resultado positivo de uma ação, ou aviso curto de retorno (ex.: GitHub conectado). */
export function notifySuccess(message: string) {
  const { title, description } = splitMessage(message);
  toast.success(title, {
    id: ACTION_RESULT_ID,
    description,
    unstyled: true,
    icon: <CheckCircleIcon />,
    classNames: classNamesFor('success'),
  });
}
