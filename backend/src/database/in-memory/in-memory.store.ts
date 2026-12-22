import { Injectable } from '@nestjs/common';
import type {
  Application,
  AuditLog,
  Deployment,
  EnvVar,
  User,
} from '../entities.js';

/**
 * "Banco de mentira" em memória, só para desenvolver e testar enquanto o
 * PostgreSQL não está ligado. Tudo some quando o servidor reinicia.
 */
@Injectable()
export class InMemoryStore {
  readonly users = new Map<string, User & { passwordHash: string }>();
  readonly applications = new Map<string, Application>();
  readonly envVars = new Map<string, EnvVar>();
  readonly deployments = new Map<string, Deployment>();
  readonly auditLogs = new Map<string, AuditLog>();

  /** Avança sempre pelo menos 1 ms, para a ordenação por data ser estável. */
  private lastTime = 0;
  now(): Date {
    this.lastTime = Math.max(Date.now(), this.lastTime + 1);
    return new Date(this.lastTime);
  }
}
