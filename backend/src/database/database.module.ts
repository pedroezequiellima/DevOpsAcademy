import { Global, Module } from '@nestjs/common';
import {
  InMemoryApplicationsRepository,
  InMemoryAuditLogsRepository,
  InMemoryDeploymentsRepository,
  InMemoryEnvVarsRepository,
  InMemoryUsersRepository,
} from './in-memory/in-memory.repositories.js';
import { InMemoryStore } from './in-memory/in-memory.store.js';
import {
  ApplicationsRepository,
  AuditLogsRepository,
  DeploymentsRepository,
  EnvVarsRepository,
  UsersRepository,
} from './repositories.js';

/**
 * ÚNICO lugar que decide onde os dados ficam guardados.
 *
 * Para ligar no PostgreSQL (tarefa da pessoa do banco), troque cada
 * `useClass: InMemory...` pela implementação com Prisma, por exemplo:
 *   { provide: UsersRepository, useClass: PrismaUsersRepository }
 * e adicione o PrismaService em `providers`.
 * Passo a passo em docs/INTEGRACAO-BANCO.md.
 */
@Global()
@Module({
  providers: [
    InMemoryStore,
    { provide: UsersRepository, useClass: InMemoryUsersRepository },
    {
      provide: ApplicationsRepository,
      useClass: InMemoryApplicationsRepository,
    },
    { provide: EnvVarsRepository, useClass: InMemoryEnvVarsRepository },
    { provide: DeploymentsRepository, useClass: InMemoryDeploymentsRepository },
    { provide: AuditLogsRepository, useClass: InMemoryAuditLogsRepository },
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
