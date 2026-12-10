import { createApp } from './create-app';
import { loadConfig } from './config/config';

async function bootstrap() {
  const app = await createApp();
  await app.listen(loadConfig().port);
}

void bootstrap();
