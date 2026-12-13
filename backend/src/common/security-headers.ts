// Cabeçalhos baratos que valem para toda resposta da API (sem CSP: o Swagger usa script inline).
// Função exportada para o teste de contrato montar o mesmo middleware na aplicação de referência.
export function securityHeaders(_req: unknown, res: { setHeader(name: string, value: string): void }, next: () => void): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
}
