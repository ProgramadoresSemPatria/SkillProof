const JWT_SECRET_MIN_LENGTH = 32;

// Em produção, cookie sem Secure, front em HTTP ou segredo JWT curto violam
// o contrato de sessão (httpOnly/Secure/SameSite=Lax; assinatura difícil de
// forjar); a exceção vale só para dev local.
export function assertProductionSafe(
  nodeEnv: string | undefined,
  cookieSecure: boolean,
  frontendOrigin: string,
  jwtSecret: string,
): void {
  if (nodeEnv !== 'production') return;

  if (!cookieSecure) {
    throw new Error('COOKIE_SECURE não pode ser false em produção (NODE_ENV=production)');
  }
  if (!frontendOrigin.startsWith('https://')) {
    throw new Error(`FRONTEND_ORIGIN precisa ser https em produção (NODE_ENV=production): ${frontendOrigin}`);
  }
  if (jwtSecret.length < JWT_SECRET_MIN_LENGTH) {
    throw new Error(`JWT_SECRET precisa ter ao menos ${JWT_SECRET_MIN_LENGTH} caracteres em produção (NODE_ENV=production)`);
  }
}
