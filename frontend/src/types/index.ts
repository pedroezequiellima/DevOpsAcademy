// Mesmos nomes de campos que a API devolve (backend/src/database/entities.ts).
export type UserRole = "ADMIN" | "DEV";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Application {
  id: string;
  name: string;
  repoUrl: string;
  branch: string;
  port: number;
  domain: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewApplication {
  name: string;
  repoUrl: string;
  branch: string;
  port: number;
  domain: string | null;
}

/** A API nunca devolve o valor real: `value` vem sempre mascarado. */
export interface EnvVar {
  id: string;
  key: string;
  value: string;
  updatedAt: string;
}

export type DeploymentStatus = "PENDING" | "SUCCESS" | "FAILED";

export interface Deployment {
  id: string;
  imageTag: string;
  status: DeploymentStatus;
  applicationId: string;
  createdAt: string;
}

export type AuditAction =
  | "APP_CREATED"
  | "APP_UPDATED"
  | "APP_DELETED"
  | "ENV_VAR_SET"
  | "ENV_VAR_DELETED"
  | "DEPLOY"
  | "ROLLBACK";

export interface AuditLog {
  id: string;
  user: string;
  action: AuditAction;
  details: string;
  createdAt: string;
}
