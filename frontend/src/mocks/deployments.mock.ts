export type MockDeployStatus = "success" | "building" | "failed" | "blocked" | "rollback";

export interface MockDeployment {
  id: string;
  version: string;
  status: MockDeployStatus;
  message?: string;
  createdAt: string;
  author: string;
}

export const mockDeployments: MockDeployment[] = [
  {
    id: "dep-1",
    version: "v1.4.2",
    status: "success",
    createdAt: "23/12/2026 14:30",
    author: "jamilly@terabits.dev",
  },
  {
    id: "dep-2",
    version: "v1.4.1",
    status: "blocked",
    message: "Deploy bloqueado: 2 testes falharam na pipeline de CI.",
    createdAt: "23/12/2026 11:15",
    author: "jamilly@terabits.dev",
  },
  {
    id: "dep-3",
    version: "v1.4.0",
    status: "success",
    createdAt: "22/12/2026 18:40",
    author: "fulano@terabits.dev",
  },
  {
    id: "dep-4",
    version: "v1.3.9",
    status: "failed",
    message: "Erro na etapa de build: dependência não encontrada.",
    createdAt: "22/12/2026 09:05",
    author: "fulano@terabits.dev",
  },
  {
    id: "dep-5",
    version: "v1.3.8",
    status: "rollback",
    createdAt: "21/12/2026 16:20",
    author: "jamilly@terabits.dev",
  },
];