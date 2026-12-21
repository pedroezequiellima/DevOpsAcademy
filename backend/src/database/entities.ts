/**
 * Formato dos dados das 5 tabelas do banco (guia do projeto, seção 4).
 *
 * Este arquivo é o CONTRATO entre o backend e a camada de banco:
 * - No código usamos camelCase (repoUrl, applicationId).
 * - No PostgreSQL as colunas ficam em snake_case (repo_url, application_id),
 *   mapeadas no schema.prisma com @map / @@map.
 * - Todos os ids são UUID (string).
 */

export const ROLES = ['ADMIN', 'DEV'] as const;
export type Role = (typeof ROLES)[number];

/** Tabela `users`. A senha (hash) nunca sai do repositório: ver UsersRepository.findCredentials. */
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

/** Tabela `applications`. */
export interface Application {
  id: string;
  /** Nome único, em minúsculas com hífens (vira nome do container / subdomínio). */
  name: string;
  /** Ex.: https://github.com/terabits/minha-api (sem .git, minúsculo). */
  repoUrl: string;
  branch: string;
  /** Porta em que a aplicação escuta dentro do container. */
  port: number;
  /** Domínio público desejado, ou null. */
  domain: string | null;
  /** Dono da aplicação (users.id). */
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Tabela `env_vars`. `value` é SEMPRE o texto criptografado, nunca o valor aberto. */
export interface EnvVar {
  id: string;
  key: string;
  value: string;
  applicationId: string;
  createdAt: Date;
  updatedAt: Date;
}

export const DEPLOYMENT_STATUSES = ['PENDING', 'SUCCESS', 'FAILED'] as const;
export type DeploymentStatus = (typeof DEPLOYMENT_STATUSES)[number];

/** Tabela `deployments`. Cada versão publicada (inclusive rollbacks) é uma linha. */
export interface Deployment {
  id: string;
  /** Imagem completa no registry, ex.: ghcr.io/terabits/minha-api:3f2a1bc */
  imageTag: string;
  status: DeploymentStatus;
  applicationId: string;
  /** Coluna `data` do guia. */
  createdAt: Date;
}

export const AUDIT_ACTIONS = [
  'APP_CREATED',
  'APP_UPDATED',
  'APP_DELETED',
  'ENV_VAR_SET',
  'ENV_VAR_DELETED',
  'DEPLOY',
  'ROLLBACK',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** Tabela `audit_logs`. */
export interface AuditLog {
  id: string;
  /** Quem fez: e-mail do usuário, ou "github-actions" quando veio do webhook. */
  user: string;
  action: AuditAction;
  /** Texto livre. Nunca colocar valores de segredos aqui. */
  details: string;
  /** Coluna `data_hora` do guia. */
  createdAt: Date;
}
