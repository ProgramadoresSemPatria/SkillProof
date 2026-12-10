import { config } from 'dotenv';
import { isSameDatabaseTarget } from '../../src/config/domain/db-url';

// Carrega o `.env` do backend e aponta DATABASE_URL para o banco exclusivo de
// e2e (DATABASE_URL_E2E). Se a variável estiver ausente ou apontar para o
// mesmo banco do dev, a suíte apaga dados reais (deleteMany sem filtro nos
// specs) — abortamos antes de qualquer teste rodar. A comparação é pelo
// destino real (host normalizado, porta, banco), não pelo texto bruto: URLs
// diferentes como `localhost` e `127.0.0.1` podem ser o mesmo banco.
config();

const devUrl = process.env.DATABASE_URL;
const e2eUrl = process.env.DATABASE_URL_E2E;

if (!e2eUrl) {
  throw new Error('DATABASE_URL_E2E não configurada: defina-a no .env antes de rodar a suíte e2e.');
}
if (devUrl) {
  let sameTarget: boolean;
  try {
    sameTarget = isSameDatabaseTarget(devUrl, e2eUrl);
  } catch {
    throw new Error('DATABASE_URL_E2E ou DATABASE_URL inválida: não é possível confirmar que o destino é um banco isolado.');
  }
  if (sameTarget) {
    throw new Error('DATABASE_URL_E2E aponta para o mesmo banco de DATABASE_URL: use um banco separado para e2e.');
  }
}

process.env.DATABASE_URL = e2eUrl;
process.env.DATABASE_URL_UNPOOLED = e2eUrl;
