import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './config/env.js';

/**
 * Configurações aplicadas tanto no servidor real (main.ts) quanto nos testes,
 * para os testes rodarem a API exatamente como ela roda de verdade.
 * Obs.: a app precisa ser criada com `{ rawBody: true }` (usado pelo webhook).
 */
export function setupApp(app: INestApplication) {
  // Valida corpo, parâmetros e query com os schemas Zod declarados nas rotas.
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  // Libera o frontend (Next.js) para chamar a API pelo navegador.
  const origins = app
    .get(ConfigService<Env, true>)
    .get('CORS_ORIGIN', { infer: true })
    .split(',')
    .map((o: string) => o.trim());
  app.enableCors({ origin: origins });

  app.enableShutdownHooks();
  return app;
}
