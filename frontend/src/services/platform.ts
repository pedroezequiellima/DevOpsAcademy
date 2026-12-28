import { apiFetch, saveToken } from "./api";
import type {
  Application,
  AuditLog,
  Deployment,
  EnvVar,
  NewApplication,
  User,
} from "@/types";

// ---------- Autenticação ----------

export async function login(email: string, password: string) {
  const { accessToken } = await apiFetch<{ accessToken: string }>("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  saveToken(accessToken);
}

export const register = (name: string, email: string, password: string) =>
  apiFetch<User>("/auth/register", {
    method: "POST",
    body: { name, email, password },
    auth: false,
  });

export const getMe = () => apiFetch<User>("/auth/me");

// ---------- Aplicações ----------

const appPath = (id: string) => `/applications/${encodeURIComponent(id)}`;

export const listApplications = () => apiFetch<Application[]>("/applications");
export const getApplication = (id: string) => apiFetch<Application>(appPath(id));
export const createApplication = (data: NewApplication) =>
  apiFetch<Application>("/applications", { method: "POST", body: data });

// ---------- Deploys ----------

/** Mais novo primeiro. */
export const listDeployments = (appId: string) =>
  apiFetch<Deployment[]>(`${appPath(appId)}/deployments`);
export const deployImage = (appId: string, imageTag: string) =>
  apiFetch<Deployment>(`${appPath(appId)}/deployments`, {
    method: "POST",
    body: { imageTag },
  });
export const rollbackTo = (appId: string, deploymentId: string) =>
  apiFetch<Deployment>(`${appPath(appId)}/rollback`, {
    method: "POST",
    body: { deploymentId },
  });
export const getLogs = (appId: string, lines = 200) =>
  apiFetch<{ lines: string[] }>(`${appPath(appId)}/logs?lines=${lines}`);

// ---------- Variáveis de ambiente ----------

const envPath = (appId: string, key: string) =>
  `${appPath(appId)}/env-vars/${encodeURIComponent(key)}`;

export const listEnvVars = (appId: string) =>
  apiFetch<EnvVar[]>(`${appPath(appId)}/env-vars`);
export const setEnvVar = (appId: string, key: string, value: string) =>
  apiFetch<EnvVar>(envPath(appId, key), { method: "PUT", body: { value } });
export const deleteEnvVar = (appId: string, key: string) =>
  apiFetch<void>(envPath(appId, key), { method: "DELETE" });

// ---------- Auditoria ----------

export const listAuditLogs = () => apiFetch<AuditLog[]>("/audit-logs");
