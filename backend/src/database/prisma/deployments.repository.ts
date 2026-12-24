import { Injectable } from '@nestjs/common';
import type { DeploymentStatus } from '../entities.js';
import { DeploymentsRepository } from '../repositories.js';
import { PrismaService } from './prisma.service.js';
import { isNotFound } from './errors.js';

@Injectable()
export class PrismaDeploymentsRepository extends 
DeploymentsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  create(data: { applicationId: string; imageTag: string; 
status: DeploymentStatus }) {
    return this.prisma.deployment.create({ data });
  }

  findById(id: string) {
    return this.prisma.deployment.findUnique({ where: { id } });
  }

  // Mais novo primeiro (o rollback usa essa ordem); id desempata datas iguais.
  listByApplication(applicationId: string) {
    return this.prisma.deployment.findMany({
      where: { applicationId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  async updateStatus(id: string, status: DeploymentStatus) {
    try {
      return await this.prisma.deployment.update({
        where: { id },
        data: { status },
      });
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  }
}