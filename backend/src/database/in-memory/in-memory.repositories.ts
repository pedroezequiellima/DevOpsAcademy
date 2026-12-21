import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  Application,
  AuditAction,
  AuditLog,
  Deployment,
  DeploymentStatus,
  EnvVar,
  User,
} from '../entities.js';
import { UniqueConstraintError } from '../errors.js';
import {
  ApplicationsRepository,
  AuditLogsRepository,
  DeploymentsRepository,
  EnvVarsRepository,
  UsersRepository,
  type CreateApplicationData,
  type CreateUserData,
  type UpdateApplicationData,
} from '../repositories.js';
import { InMemoryStore } from './in-memory.store.js';

// Sempre devolvemos cópias, para ninguém alterar o "banco" sem querer.
const copy = <T extends object>(value: T): T => ({ ...value });
const newestFirst = (a: { createdAt: Date }, b: { createdAt: Date }) =>
  b.createdAt.getTime() - a.createdAt.getTime();

@Injectable()
export class InMemoryUsersRepository extends UsersRepository {
  constructor(private readonly store: InMemoryStore) {
    super();
  }

  async create(data: CreateUserData): Promise<User> {
    const email = data.email.toLowerCase();
    for (const user of this.store.users.values()) {
      if (user.email === email) throw new UniqueConstraintError('email');
    }
    const row = {
      id: randomUUID(),
      ...data,
      email,
      createdAt: this.store.now(),
    };
    this.store.users.set(row.id, row);
    return this.toUser(row);
  }

  async findById(id: string): Promise<User | null> {
    const row = this.store.users.get(id);
    return row ? this.toUser(row) : null;
  }

  async findCredentials(email: string) {
    const wanted = email.toLowerCase();
    for (const row of this.store.users.values()) {
      if (row.email === wanted)
        return { user: this.toUser(row), passwordHash: row.passwordHash };
    }
    return null;
  }

  async count(): Promise<number> {
    return this.store.users.size;
  }

  private toUser({
    passwordHash: _hash,
    ...user
  }: User & { passwordHash: string }): User {
    return user;
  }
}

@Injectable()
export class InMemoryApplicationsRepository extends ApplicationsRepository {
  constructor(private readonly store: InMemoryStore) {
    super();
  }

  async create(data: CreateApplicationData): Promise<Application> {
    this.assertUnique(data);
    const now = this.store.now();
    const row: Application = {
      id: randomUUID(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.store.applications.set(row.id, row);
    return copy(row);
  }

  async findById(id: string) {
    const row = this.store.applications.get(id);
    return row ? copy(row) : null;
  }

  async findAll() {
    return [...this.store.applications.values()].map(copy);
  }

  async findByOwner(userId: string) {
    return [...this.store.applications.values()]
      .filter((a) => a.userId === userId)
      .map(copy);
  }

  async findByRepo(repoUrl: string, branch: string) {
    return [...this.store.applications.values()]
      .filter((a) => a.repoUrl === repoUrl && a.branch === branch)
      .map(copy);
  }

  async update(id: string, data: UpdateApplicationData) {
    const row = this.store.applications.get(id);
    if (!row) return null;
    this.assertUnique(data, id);
    const updated: Application = {
      ...row,
      ...data,
      updatedAt: this.store.now(),
    };
    this.store.applications.set(id, updated);
    return copy(updated);
  }

  async delete(id: string) {
    if (!this.store.applications.delete(id)) return false;
    // cascade, como o banco vai fazer (onDelete: Cascade)
    for (const [key, env] of this.store.envVars) {
      if (env.applicationId === id) this.store.envVars.delete(key);
    }
    for (const [key, dep] of this.store.deployments) {
      if (dep.applicationId === id) this.store.deployments.delete(key);
    }
    return true;
  }

  private assertUnique(
    data: { name?: string; domain?: string | null },
    ignoreId?: string,
  ) {
    for (const app of this.store.applications.values()) {
      if (app.id === ignoreId) continue;
      if (data.name !== undefined && app.name === data.name)
        throw new UniqueConstraintError('name');
      if (data.domain && app.domain === data.domain)
        throw new UniqueConstraintError('domain');
    }
  }
}

@Injectable()
export class InMemoryEnvVarsRepository extends EnvVarsRepository {
  constructor(private readonly store: InMemoryStore) {
    super();
  }

  async listByApplication(applicationId: string) {
    return [...this.store.envVars.values()]
      .filter((e) => e.applicationId === applicationId)
      .sort((a, b) => a.key.localeCompare(b.key))
      .map(copy);
  }

  async upsert(
    applicationId: string,
    key: string,
    encryptedValue: string,
  ): Promise<EnvVar> {
    const now = this.store.now();
    const existing = [...this.store.envVars.values()].find(
      (e) => e.applicationId === applicationId && e.key === key,
    );
    const row: EnvVar = existing
      ? { ...existing, value: encryptedValue, updatedAt: now }
      : {
          id: randomUUID(),
          key,
          value: encryptedValue,
          applicationId,
          createdAt: now,
          updatedAt: now,
        };
    this.store.envVars.set(row.id, row);
    return copy(row);
  }

  async delete(applicationId: string, key: string) {
    for (const [id, e] of this.store.envVars) {
      if (e.applicationId === applicationId && e.key === key)
        return this.store.envVars.delete(id);
    }
    return false;
  }
}

@Injectable()
export class InMemoryDeploymentsRepository extends DeploymentsRepository {
  constructor(private readonly store: InMemoryStore) {
    super();
  }

  async create(data: {
    applicationId: string;
    imageTag: string;
    status: DeploymentStatus;
  }) {
    const row: Deployment = {
      id: randomUUID(),
      ...data,
      createdAt: this.store.now(),
    };
    this.store.deployments.set(row.id, row);
    return copy(row);
  }

  async findById(id: string) {
    const row = this.store.deployments.get(id);
    return row ? copy(row) : null;
  }

  async listByApplication(applicationId: string) {
    return [...this.store.deployments.values()]
      .filter((d) => d.applicationId === applicationId)
      .sort(newestFirst)
      .map(copy);
  }

  async updateStatus(id: string, status: DeploymentStatus) {
    const row = this.store.deployments.get(id);
    if (!row) return null;
    row.status = status;
    return copy(row);
  }
}

@Injectable()
export class InMemoryAuditLogsRepository extends AuditLogsRepository {
  constructor(private readonly store: InMemoryStore) {
    super();
  }

  async create(data: {
    user: string;
    action: AuditAction;
    details: string;
  }): Promise<AuditLog> {
    const row: AuditLog = {
      id: randomUUID(),
      ...data,
      createdAt: this.store.now(),
    };
    this.store.auditLogs.set(row.id, row);
    return copy(row);
  }

  async list(filter: { user?: string } = {}) {
    return [...this.store.auditLogs.values()]
      .filter((log) => !filter.user || log.user === filter.user)
      .sort(newestFirst)
      .map(copy);
  }
}
