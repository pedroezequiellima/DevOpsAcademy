import { Injectable } from '@nestjs/common';
import { EnvVarsRepository } from '../repositories.js';
import { PrismaService } from './prisma.service.js';

/**
 * Variáveis de ambiente: value é SEMPRE o texto cifrado pelo EnvVarsService.
 * Upsert pela chave composta (applicationId, key); listagem ordenada por key.
 */
@Injectable()
export class PrismaEnvVarsRepository extends EnvVarsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  listByApplication(applicationId: string) {
    return this.prisma.envVar.findMany({
      where: { applicationId },
      orderBy: { key: 'asc' },
    });
  }

  upsert(applicationId: string, key: string, encryptedValue: 
string) {
    return this.prisma.envVar.upsert({
      where: { applicationId_key: { applicationId, key } },
      create: { applicationId, key, value: encryptedValue },
      update: { value: encryptedValue },
    });
  }

  async delete(applicationId: string, key: string) {
    const result = await this.prisma.envVar.deleteMany({
      where: { applicationId, key },
    });
    return result.count > 0;
  }
}