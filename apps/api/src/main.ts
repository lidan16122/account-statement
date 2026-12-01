import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { loadAppConfig } from './config/app.config.js';

/** Start the API: read the environment once, build the app, listen on PORT (Cloud Run sets it). */
async function bootstrap(): Promise<void> {
  const config = loadAppConfig(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(config));
  configureApp(app, config);
  app.enableShutdownHooks();
  await app.listen(config.port);
}

await bootstrap();
