import 'reflect-metadata';

import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { config } from '@ecom/config';
import { logError, createLogger } from '@ecom/logger';

import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = await createLogger({
    service: config.app.name,
    environment: config.env,
    level: config.log.level,
    pretty: config.isDev,
  });

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
  });

  app.set('trust proxy', 1);
  app.enableShutdownHooks();

  app.use((req: { method?: string; url?: string }, _res: unknown, next: () => void) => {
    logger.debug({ method: req.method, url: req.url }, 'request');
    next();
  });

  await app.listen(config.app.port, '0.0.0.0');
  logger.info({ port: config.app.port, env: config.env }, 'API listening');
}

bootstrap().catch((err: unknown) => {
  const fallback = {
    info: (m: string) => console.log(m),
    error: (m: string) => console.error(m),
  };
  try {
    void createLogger({ service: 'bootstrap', level: 'fatal' }).then((logger) => {
      logError(logger, err, 'bootstrap failed');
    });
  } catch {
    fallback.error('bootstrap failed');
  }
});
