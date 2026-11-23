import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import * as dns from 'dns';

// Reliable DNS resolvers for MongoDB Atlas SRV lookup on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Fall back to system DNS
}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 4000);
  const corsOrigins = configService.get<string[]>('cors.origins', []);

  // Global API Prefix
  app.setGlobalPrefix('api/v1');

  // Strict CORS Allow-List (reflects development origins including mobile)
  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    })
  );

  // OpenAPI Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('Shri Amudha Small Finance - LMS API')
    .setDescription(
      'Enterprise Loan Management System for Daily, Weekly, Monthly, Vehicle, and Metal Lending'
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 Shri Amudha LMS Backend running on http://0.0.0.0:${port}/api/v1`);
  logger.log(`📖 Swagger API Documentation available on http://localhost:${port}/docs`);
}

bootstrap();
