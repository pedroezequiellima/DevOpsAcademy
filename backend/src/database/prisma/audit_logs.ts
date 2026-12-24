import { Injectable } from '@nestjs/common';
import type { AuditAction } from '../entities.js';
import { AuditLogsRepository } from '../repositories.js';
import { PrismaService } from './prisma.service.js';

/**
 * user é texto puro (e-mail ou "github-actions"), sem FK: o histórico
 * sobrevive à exclusão de usuários. Filtro opcional por usuário (DEV vê só o seu).
 */
@Injectable()
export class PrismaAuditLogsRepository extends 
AuditLogsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  create(data: { user: string; action: AuditAction; details: 
string }) {
    return this.prisma.auditLog.create({ data });
  }

  list(filter: { user?: string } = {}) {
    return this.prisma.auditLog.findMany({
      where: filter.user ? { user: filter.user } : undefined,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }
}