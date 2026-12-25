import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import * as express from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, {
    cors: false, // configuré manuellement ci-dessous
  });

  const port = process.env.PORT || 3001;
  const webOrigin = process.env.WEB_ORIGIN || 'http://localhost:3000';

  const dbUrl = process.env.DATABASE_URL || '';
  if (dbUrl) {
    const maskedUrl = dbUrl.replace(/:([^:@]+)@/, ':****@');
    logger.log(`📦 Database configured: ${maskedUrl}`);
  } else {
    logger.warn('⚠️ No DATABASE_URL provided, falling back to local postgres default');
  }

  // Autoriser CORS pour le frontend Next.js et origines de dev
  const allowedOrigins = [
    webOrigin,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://alerte-residence-ci.vercel.app',
    'http://localhost:3002',
    ...(process.env.BACKOFFICE_ORIGIN ? [process.env.BACKOFFICE_ORIGIN] : []),
  ];

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(new Error('Origine non autorisée par la politique CORS.'), false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Idempotency-Key',
      'x-token',
      'X-Requested-With',
    ],
    exposedHeaders: ['Idempotent-Replayed', 'Content-Disposition'],
  });

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 Alerte Résidence CI API running on: http://localhost:${port}`);
  logger.log(`🌍 Health check available at: http://localhost:${port}/health`);
}

bootstrap();
