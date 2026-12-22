import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import type { Application, User } from '../database/entities.js';
import { UniqueConstraintError } from '../database/errors.js';
import { ApplicationsRepository } from '../database/repositories.js';
import type {
  CreateApplicationInput,
  UpdateApplicationInput,
} from './applications.schemas.js';

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly apps: ApplicationsRepository,
    private readonly audit: AuditService,
  ) {}

  async create(user: User, input: CreateApplicationInput) {
    const app = await this.mapConflicts(() =>
      this.apps.create({ ...input, userId: user.id }),
    );
    await this.audit.record(
      user,
      'APP_CREATED',
      `Aplicação "${app.name}" criada (${app.repoUrl}@${app.branch})`,
    );
    return app;
  }

  /** ADMIN vê todas as aplicações; DEV só as dele. */
  list(user: User) {
    return user.role === 'ADMIN'
      ? this.apps.findAll()
      : this.apps.findByOwner(user.id);
  }

  /**
   * Busca uma aplicação que o usuário pode acessar.
   * Se não existir OU for de outra pessoa, responde 404 (não 403),
   * para não revelar que a aplicação existe. Usado pelos outros módulos.
   */
  async getAccessible(user: User, id: string): Promise<Application> {
    const app = await this.apps.findById(id);
    if (!app || (user.role !== 'ADMIN' && app.userId !== user.id)) {
      throw new NotFoundException('Aplicação não encontrada');
    }
    return app;
  }

  async update(user: User, id: string, input: UpdateApplicationInput) {
    await this.getAccessible(user, id);
    const app = await this.mapConflicts(() => this.apps.update(id, input));
    if (!app) throw new NotFoundException('Aplicação não encontrada');
    await this.audit.record(
      user,
      'APP_UPDATED',
      `Aplicação "${app.name}" alterada: ${Object.keys(input).join(', ')}`,
    );
    return app;
  }

  async remove(user: User, id: string) {
    const app = await this.getAccessible(user, id);
    await this.apps.delete(id);
    await this.audit.record(
      user,
      'APP_DELETED',
      `Aplicação "${app.name}" removida`,
    );
  }

  private async mapConflicts<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        const what = error.field === 'domain' ? 'Domínio' : 'Nome de aplicação';
        throw new ConflictException(`${what} já está em uso`);
      }
      throw error;
    }
  }
}
