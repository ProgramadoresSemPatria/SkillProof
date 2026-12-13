import { createApp } from './create-app';
import type { AppConfig } from './infra/config/config';
import { APP_CONFIG } from './infra/config/config.module';

async function bootstrap() {
  const app = await createApp();
  await app.listen(app.get<AppConfig>(APP_CONFIG).port);
}

void bootstrap();
