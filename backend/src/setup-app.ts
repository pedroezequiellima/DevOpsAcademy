import {
  StandardSchemaValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import type { Env } from './config/env.js';

/**
 * Configurações aplicadas tanto no servidor real (main.ts) quanto nos testes,
 * para os testes rodarem a API exatamente como ela roda de verdade.
 * Obs.: a app precisa ser criada com `{ rawBody: true }` (usado pelo webhook).
 */
export function setupApp(app: INestApplication) {
  const config = app.get(ConfigService<Env, true>);

  // Cabeçalhos de segurança HTTP (esconde "X-Powered-By: Express",
  // bloqueia a API dentro de iframes, ativa HSTS etc.).
  app.use(helmet());

  // Atrás do Traefik: confia só no proxy informado, para o limite de
  // tentativas usar o IP real do cliente (e não o IP do proxy).
  const trustProxy = config.get('TRUST_PROXY', { infer: true });
  if (trustProxy) {
    app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
  }

  // Valida corpo, parâmetros e query com os schemas Zod declarados nas rotas.
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  // Só o frontend (Next.js) pode chamar a API pelo navegador.
  const origins = config
    .get('CORS_ORIGIN', { infer: true })
    .split(',')
    .map((o: string) => o.trim());
  app.enableCors({ origin: origins });

  app.enableShutdownHooks();
  return app;
}
