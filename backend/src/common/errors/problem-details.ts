// Corpo de erro no formato RFC 9457 (application/problem+json). `code` é o
// contrato estável que o web traduz; `title`/`detail` são só legibilidade.
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  code: string;
  details?: Record<string, unknown>;
}

export function buildProblem(status: number, code: string, title: string, details?: Record<string, unknown>): ProblemDetails {
  return { type: 'about:blank', title, status, code, ...(details ? { details } : {}) };
}
