export type UserRole = "ADMIN" | "DEV";

export interface User {
  id: string;
  nome: string;
  email: string;
  cargo: UserRole;
}

export type AppStatus = "ONLINE" | "BUILDING" | "ERROR";

export interface Application {
  id: string;
  nome: string;
  repo_url: string;
  branch: string;
  porta: number;
  dominio: string;
  user_id: string;
  status?: AppStatus;
}

export interface EnvVar {
  id: string;
  chave: string;
  valor: string;
  application_id: string;
}

export type DeployStatus = "SUCCESS" | "BUILDING" | "FAILED_TESTS" | "ROLLBACK";

export interface Deployment {
  id: string;
  image_tag: string;
  status: DeployStatus;
  data: string;
  application_id: string;
}

export interface AuditLog {
  id: string;
  usuario: string;
  acao: string;
  detalhes: string;
  data_hora: string;
}