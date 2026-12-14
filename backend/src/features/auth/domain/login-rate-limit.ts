// ISSUE-70: a correção de timing (ISSUE-65) faz todo login com e-mail
// inexistente pagar o custo de um `argon2.verify` (~34ms/64MB), removendo a
// rejeição barata que existia antes. Sem limite de requisições por IP, isso
// vira negação de serviço de baixo custo. Limite por IP, não por conta — o
// bloqueio de 5 tentativas (login-lockout.ts) já cobre o caso de uma conta
// específica.
export const LOGIN_RATE_LIMIT_TTL_MS = 60 * 1000;
export const LOGIN_RATE_LIMIT_MAX_ATTEMPTS = 10;

// Cada cadastro paga um argon2 e grava no banco: sem limite, um script cria contas sem parar.
export const SIGNUP_RATE_LIMIT_TTL_MS = 60 * 1000;
export const SIGNUP_RATE_LIMIT_MAX_ATTEMPTS = 5;
