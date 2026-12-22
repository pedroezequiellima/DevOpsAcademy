import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { swaggerEnabled, type Env } from './config/env.js';
import { setupApp } from './setup-app.js';

const app = setupApp(await NestFactory.create(AppModule, { rawBody: true }));

const config = app.get(ConfigService<Env, true>);
const showDocs = swaggerEnabled({
  NODE_ENV: config.get('NODE_ENV', { infer: true }),
  SWAGGER_ENABLED: config.get('SWAGGER_ENABLED', { infer: true }),
});

// Documentação automática de todas as rotas: http://localhost:3000/docs
// Desligada em produção por padrão (não expor o mapa da API para qualquer um).
if (showDocs) {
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
}

const port = config.get('PORT', { infer: true });
await app.listen(port, '0.0.0.0');
console.log(
  `API rodando em http://localhost:${port}` +
    (showDocs ? `  |  Swagger: http://localhost:${port}/docs` : ''),
);
