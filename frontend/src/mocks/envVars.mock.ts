export interface MockEnvVar {
  id: string;
  key: string;
  value: string;
}

export const mockEnvVars: MockEnvVar[] = [
  {
    id: "env-1",
    key: "DATABASE_URL",
    value: "postgresql://terabits:senha123@localhost:5432/devops_academy",
  },
  {
    id: "env-2",
    key: "JWT_SECRET",
    value: "super-secret-jwt-key-987654321",
  },
  {
    id: "env-3",
    key: "API_PORT",
    value: "3001",
  },
  {
    id: "env-4",
    key: "NEXT_PUBLIC_API_URL",
    value: "http://localhost:3001",
  },
];