import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.js';
import { setupApp } from './setup-app.js';

const app = setupApp(await NestFactory.create(AppModule, { rawBody: true }));

// Documentação automática de todas as rotas: http://localhost:3000/docs
const swaggerConfig = new DocumentBuilder()
  .setTitle('Terabits Deploy Platform - API')
  .setDescription(
    'Backend da plataforma de deploy (Projeto Integrador Terabits)',
  )
  .setVersion('0.1.0')
  .addBearerAuth()
  .build();
SwaggerModule.setup('docs', app, () =>
  SwaggerModule.createDocument(app, swaggerConfig),
);

const port = app.get(ConfigService<Env, true>).get('PORT', { infer: true });
await app.listen(port, '0.0.0.0');
console.log(
  `API rodando em http://localhost:${port}  |  Swagger: http://localhost:${port}/docs`,
);
