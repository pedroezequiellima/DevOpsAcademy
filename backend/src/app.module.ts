import { Module } from '@nestjs/common';
<<<<<<< HEAD
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
=======
>>>>>>> 4233c50 (feat(backend): estrutura inicial da API da plataforma de deploy)
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { ApplicationsModule } from './applications/applications.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { validateEnv, type Env } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { DeploymentsModule } from './deployments/deployments.module.js';
import { EnvVarsModule } from './env-vars/env-vars.module.js';
import { HealthController } from './health/health.controller.js';
import { WebhooksModule } from './webhooks/webhooks.module.js';

@Module({
  imports: [
    // Lê o .env e valida (src/config/env.ts). Variável errada = app não sobe.
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),

    // Guarda global: TODA rota exige login (token JWT), exceto as marcadas com @Public().
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET', { infer: true }),
          ttl: config.get('JWT_TTL', { infer: true }),
        },
        refreshToken: false,
      }),
    }),

<<<<<<< HEAD
    // Limite geral: 120 requisições por minuto por IP (login tem limite próprio, mais baixo).
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),

=======
>>>>>>> 4233c50 (feat(backend): estrutura inicial da API da plataforma de deploy)
    DatabaseModule,
    AuditModule,
    AuthModule,
    ApplicationsModule,
    EnvVarsModule,
    DeploymentsModule,
    WebhooksModule,
  ],
  controllers: [HealthController],
<<<<<<< HEAD
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
=======
>>>>>>> 4233c50 (feat(backend): estrutura inicial da API da plataforma de deploy)
})
export class AppModule {}
