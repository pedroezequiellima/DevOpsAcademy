import { Injectable } from '@nestjs/common';
import {
  ApplicationsRepository,
  type CreateApplicationData,
  type UpdateApplicationData,
} from '../repositories.js';
import { PrismaService } from './prisma.service.js';
import { isNotFound, throwDomainError } from './errors.js';

/**
 * Implementação em PostgreSQL do contrato de aplicações.
 * P2002 vira UniqueConstraintError (409); P2025 vira null/false.
 * O cascade de env_vars/deployments é feito pelo banco (schema.prisma).
 */
@Injectable()
export class PrismaApplicationsRepository extends 
ApplicationsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(data: CreateApplicationData) {
    try {
      return await this.prisma.application.create({ data });
    } catch (e) {
      return throwDomainError(e);
    }
  }

  findById(id: string) {
    return this.prisma.application.findUnique({ where: { id } 
});
  }

  findAll() {
    return this.prisma.application.findMany();
  }

  findByOwner(userId: string) {
    return this.prisma.application.findMany({ where: { userId } 
});
  }

  findByRepo(repoUrl: string, branch: string) {
    return this.prisma.application.findMany({ where: { repoUrl, 
branch } });
  }

  async update(id: string, data: UpdateApplicationData) {
    try {
      return await this.prisma.application.update({ where: { id 
}, data });
    } catch (e) {
      if (isNotFound(e)) return null; // "não encontrado" => null (contrato)
      return throwDomainError(e);
    }
  }

  async delete(id: string) {
    try {
      await this.prisma.application.delete({ where: { id } });
      return true;
    } catch (e) {
      if (isNotFound(e)) return false; // "não encontrado" => false (contrato)
      throw e;
    }
  }
}