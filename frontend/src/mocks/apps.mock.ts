export interface MockApp {
  id: string;
  name: string;
  repoUrl: string;
  branch: string;
  status: "running" | "building" | "failed";
  updatedAt: string;
}

export interface MockAuditLog {
  id: string;
  user: string;
  action: string;
  target: string;
  createdAt: string;
}

export const mockApps: MockApp[] = [
  {
    id: "1",
    name: "terabits-api",
    repoUrl: "https://github.com/org/terabits-api",
    branch: "main",
    status: "running",
    updatedAt: "há 10 min",
  },
  {
    id: "2",
    name: "terabits-frontend",
    repoUrl: "https://github.com/org/terabits-frontend",
    branch: "main",
    status: "building",
    updatedAt: "há 2 min",
  },
  {
    id: "3",
    name: "worker-notificacoes",
    repoUrl: "https://github.com/org/worker-notificacoes",
    branch: "develop",
    status: "failed",
    updatedAt: "há 1 hora",
  },
];

export const mockAuditLogs: MockAuditLog[] = [
  {
    id: "log-1",
    user: "jamilly@terabits.dev",
    action: "DEPLOY_STARTED",
    target: "terabits-api",
    createdAt: "22/12/2026 14:10",
  },
  {
    id: "log-2",
    user: "fulano@terabits.dev",
    action: "ENV_UPDATED",
    target: "terabits-frontend",
    createdAt: "22/12/2026 14:25",
  },
  {
    id: "log-3",
    user: "jamilly@terabits.dev",
    action: "APP_CREATED",
    target: "worker-notificacoes",
    createdAt: "22/12/2026 15:00",
  },
];