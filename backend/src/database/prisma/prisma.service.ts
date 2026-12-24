import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Cliente Prisma injetável no Nest. Lê o DATABASE_URL do ambiente
 * (.env no desenvolvimento, testEnv no e2e) e abre/fecha a conexão
 * junto com o ciclo de vida da aplicação.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}