import { toast } from 'sonner';

/** `id` fixo: repetir a mesma falha troca o toast em vez de empilhar vários iguais. */
const ACTION_RESULT_ID = 'action-result';

/** Erro de uma ação do usuário (iniciar, enviar, refazer…): aparece como toast, não dentro da tela. */
export function notifyError(message: string) {
  toast.error(message, { id: ACTION_RESULT_ID });
}

/** Resultado positivo de uma ação, ou aviso curto de retorno (ex.: GitHub conectado). */
export function notifySuccess(message: string) {
  toast.success(message, { id: ACTION_RESULT_ID });
}
