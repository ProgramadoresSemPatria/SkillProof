// Erros que o servidor transforma em resposta HTTP (arquivo protegido).

// Vira `status` com `{"error": code, ...details}`.
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(status: number, code: string, details: Record<string, unknown> = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Uma etapa ainda não implementada: vira 501 `{"error": "NOT_IMPLEMENTED"}`.
export class NotImplementedError extends Error {
  constructor() {
    super('NOT_IMPLEMENTED');
  }
}
