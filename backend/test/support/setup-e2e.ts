import { config } from 'dotenv';

// Carrega o `.env` do backend e aponta DATABASE_URL para o banco exclusivo de
// e2e (DATABASE_URL_E2E), para a suíte nunca gravar no banco de dev.
config();

if (process.env.DATABASE_URL_E2E) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_E2E;
  process.env.DATABASE_URL_UNPOOLED = process.env.DATABASE_URL_E2E;
}
