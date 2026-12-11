// Erro de domínio com código estável (RFC 9457 via ProblemDetailsFilter).
export class DomainError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    title: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(title);
  }
}
