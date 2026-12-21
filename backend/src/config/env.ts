import { z } from 'zod';

/**
 * Variáveis de ambiente que o backend precisa para subir.
 * Se alguma estiver faltando ou inválida, a aplicação NÃO inicia
 * e mostra no terminal qual variável está errada.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  // Assina os tokens de login (JWT). Mínimo 32 caracteres.
  // Gere com: openssl rand -hex 32
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET precisa ter pelo menos 32 caracteres'),
  JWT_TTL: z.string().default('1h'),

  // Chave usada para criptografar os valores das variáveis de ambiente das apps.
  // Mínimo 32 caracteres. NUNCA troque depois de ter dados salvos (os valores antigos não abrem mais).
  ENCRYPTION_KEY: z
    .string()
    .min(32, 'ENCRYPTION_KEY precisa ter pelo menos 32 caracteres'),

  // Segredo compartilhado com o GitHub Actions #2 para assinar o webhook.
  WEBHOOK_SECRET: z
    .string()
    .min(16, 'WEBHOOK_SECRET precisa ter pelo menos 16 caracteres'),

  // Origem do frontend (Next.js) liberada no CORS. Várias separadas por vírgula.
  CORS_ORIGIN: z.string().default('http://localhost:3001'),

  // Usada pela camada de banco (Prisma) quando ela for conectada.
  DATABASE_URL: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Variáveis de ambiente inválidas (confira o arquivo .env):\n${problems}`,
    );
  }
  return result.data;
}
