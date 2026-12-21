import type {
  Application,
  AuditAction,
  AuditLog,
  Deployment,
  DeploymentStatus,
  EnvVar,
  Role,
  User,
} from './entities.js';

/**
 * Os "contratos" de acesso a dados. O backend inteiro só conversa com
 * essas classes abstratas, nunca direto com o banco.
 *
 * Hoje elas são implementadas em memória (pasta in-memory/).
 * Para ligar no PostgreSQL basta criar implementações com Prisma
 * (pasta prisma/) e trocar o vínculo em database.module.ts.
 * Nenhum controller ou service precisa mudar.
 *
 * Regras que toda implementação deve seguir:
 * - Valores únicos duplicados lançam UniqueConstraintError (errors.ts).
 * - "Não encontrado" retorna null (nunca lança).
 * - Listas de deployments e audit_logs vêm da mais nova para a mais antiga.
 */

export interface CreateUserData {
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
}

export abstract class UsersRepository {
  /** E-mail duplicado: UniqueConstraintError('email'). */
  abstract create(data: CreateUserData): Promise<User>;
  abstract findById(id: string): Promise<User | null>;
  /** Único método que devolve o hash da senha (usado só no login). */
  abstract findCredentials(
    email: string,
  ): Promise<{ user: User; passwordHash: string } | null>;
  abstract count(): Promise<number>;
}

export type CreateApplicationData = Omit<
  Application,
  'id' | 'createdAt' | 'updatedAt'
>;
export type UpdateApplicationData = Partial<
  Pick<Application, 'name' | 'repoUrl' | 'branch' | 'port' | 'domain'>
>;

export abstract class ApplicationsRepository {
  /** Nome ou domínio duplicado: UniqueConstraintError('name' | 'domain'). */
  abstract create(data: CreateApplicationData): Promise<Application>;
  abstract findById(id: string): Promise<Application | null>;
  /** Todas as aplicações (para ADMIN). */
  abstract findAll(): Promise<Application[]>;
  abstract findByOwner(userId: string): Promise<Application[]>;
  /** Usado pelo webhook: quais apps usam esse repositório + branch. */
  abstract findByRepo(repoUrl: string, branch: string): Promise<Application[]>;
  /** Retorna null se não existir. Duplicados: UniqueConstraintError. */
  abstract update(
    id: string,
    data: UpdateApplicationData,
  ): Promise<Application | null>;
  /** Também apaga env_vars e deployments da aplicação (cascade). */
  abstract delete(id: string): Promise<boolean>;
}

export abstract class EnvVarsRepository {
  abstract listByApplication(applicationId: string): Promise<EnvVar[]>;
  /** Cria, ou atualiza se a chave já existir na aplicação (chave única por app). */
  abstract upsert(
    applicationId: string,
    key: string,
    encryptedValue: string,
  ): Promise<EnvVar>;
  abstract delete(applicationId: string, key: string): Promise<boolean>;
}

export abstract class DeploymentsRepository {
  abstract create(data: {
    applicationId: string;
    imageTag: string;
    status: DeploymentStatus;
  }): Promise<Deployment>;
  abstract findById(id: string): Promise<Deployment | null>;
  /** Mais novo primeiro. */
  abstract listByApplication(applicationId: string): Promise<Deployment[]>;
  abstract updateStatus(
    id: string,
    status: DeploymentStatus,
  ): Promise<Deployment | null>;
}

export abstract class AuditLogsRepository {
  abstract create(data: {
    user: string;
    action: AuditAction;
    details: string;
  }): Promise<AuditLog>;
  /** Mais novo primeiro. Com `user`, só os registros daquele usuário. */
  abstract list(filter?: { user?: string }): Promise<AuditLog[]>;
}
