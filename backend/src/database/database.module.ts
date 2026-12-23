import { Global, Module } from '@nestjs/common';
import { PrismaApplicationsRepository } from './prisma/applications.repository.js';
import { PrismaAuditLogsRepository } from './prisma/audit_logs.js';
import { PrismaDeploymentsRepository } from './prisma/deployments.repository.js';
import { PrismaEnvVarsRepository } from './prisma/env_vars.respositories.js';
import { PrismaService } from './prisma/prisma.service.js';
import { PrismaUsersRepository } from './prisma/users.repository.js';
import {
  ApplicationsRepository,
  AuditLogsRepository,
  DeploymentsRepository,
  EnvVarsRepository,
  UsersRepository,
} from './repositories.js';

/**
 * ÚNICO lugar que decide onde os dados ficam guardados.
 * Ligado ao PostgreSQL via Prisma (docs/INTEGRACAO-BANCO.md).
 * PrismaService gerencia a conexão; @Global + exports disponibilizam
 * os 5 repositórios para o restante da aplicação sem alterar outros módulos.
 */
@Global()
@Module({
  providers: [
    PrismaService,
    { provide: UsersRepository, useClass: PrismaUsersRepository },
    {
      provide: ApplicationsRepository,
      useClass: PrismaApplicationsRepository,
    },
    { provide: EnvVarsRepository, useClass: PrismaEnvVarsRepository },
    {
      provide: DeploymentsRepository,
      useClass: PrismaDeploymentsRepository,
    },
    { provide: AuditLogsRepository, useClass: PrismaAuditLogsRepository },
  ],
  exports: [
    UsersRepository,
    ApplicationsRepository,
    EnvVarsRepository,
    DeploymentsRepository,
    AuditLogsRepository,
  ],
})
export class DatabaseModule {}