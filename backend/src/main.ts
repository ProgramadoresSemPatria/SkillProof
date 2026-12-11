import { createApp } from './create-app';
import type { AppConfig } from './config/config';
import { APP_CONFIG } from './config/config.module';

async function bootstrap() {
  const app = await createApp();
  await app.listen(app.get<AppConfig>(APP_CONFIG).port);
}

void bootstrap();
