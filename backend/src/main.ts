import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as express from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';
import { securityHeadersMiddleware } from './common/middleware/security-headers.middleware';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Additional Security Controls (Sec. 18.2): hide Express fingerprint & apply OWASP headers
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.use(securityHeadersMiddleware);

  const uploadsDir = path.join(process.cwd(), 'uploads', 'inspections');
  fs.mkdirSync(uploadsDir, { recursive: true });
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  const corsOrigins = (config.get<string>('CORS_ORIGIN') || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = Number(config.get<string>('PORT') || 4000);
  await app.listen(port, '0.0.0.0');
  console.log(`AgroCommand Backend API listening on http://localhost:${port}/api/v1`);
}

bootstrap();
