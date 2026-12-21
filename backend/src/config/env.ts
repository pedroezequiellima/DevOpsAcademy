import { z } from 'zod';

/**
 * Variáveis de ambiente que o backend precisa para subir.
 * Se alguma estiver faltando ou inválida, a aplicação NÃO inicia
 * e mostra no terminal qual variável está errada.
 */
export const envSchema = z
  .object({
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

    // ---------- Segurança (ver docs/SEGURANCA.md) ----------

    // E-mail de quem pode virar o PRIMEIRO ADMIN. Obrigatório em produção, para
    // ninguém de fora se cadastrar primeiro e virar dono da plataforma.
    ADMIN_EMAIL: z
      .email()
      .transform((v) => v.toLowerCase())
      .optional(),

    // Cadastro aberto? "false": só um ADMIN logado cadastra novos usuários.
    // Se não informado: aberto em desenvolvimento, FECHADO em produção.
    ALLOW_PUBLIC_REGISTRATION: z.enum(['true', 'false']).optional(),

    // Swagger em /docs. Se não informado: ligado em desenvolvimento, DESLIGADO em produção.
    SWAGGER_ENABLED: z.enum(['true', 'false']).optional(),

    // De onde as imagens podem vir (prefixos separados por vírgula).
    // Ex.: ghcr.io/terabits/  -> impede publicar imagens de qualquer lugar da internet.
    ALLOWED_IMAGE_PREFIXES: z.string().default('ghcr.io/'),

    // Endereço do proxy (Traefik) na frente da API, para o limite de tentativas
    // enxergar o IP real do cliente. Ex.: loopback, 10.0.0.0/8. Vazio = sem proxy.
    TRUST_PROXY: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && !env.ADMIN_EMAIL) {
      ctx.addIssue({
        code: 'custom',
        path: ['ADMIN_EMAIL'],
        message:
          'Obrigatório em produção (e-mail de quem vira o primeiro ADMIN)',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

const isProd = (env: Pick<Env, 'NODE_ENV'>) => env.NODE_ENV === 'production';

/** Cadastro aberto para qualquer pessoa? */
export const publicRegistrationAllowed = (
  env: Pick<Env, 'NODE_ENV' | 'ALLOW_PUBLIC_REGISTRATION'>,
) =>
  env.ALLOW_PUBLIC_REGISTRATION
    ? env.ALLOW_PUBLIC_REGISTRATION === 'true'
    : !isProd(env);

export const swaggerEnabled = (
  env: Pick<Env, 'NODE_ENV' | 'SWAGGER_ENABLED'>,
) => (env.SWAGGER_ENABLED ? env.SWAGGER_ENABLED === 'true' : !isProd(env));

export const allowedImagePrefixes = (
  env: Pick<Env, 'ALLOWED_IMAGE_PREFIXES'>,
) =>
  env.ALLOWED_IMAGE_PREFIXES.split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);

export function validateEnv(raw: Record<string, unknown>): Env {
  // Linha vazia no .env (ex.: ADMIN_EMAIL=) conta como "não informado".
  const cleaned = Object.fromEntries(
    Object.entries(raw).filter(([, value]) => value !== ''),
  );
  const result = envSchema.safeParse(cleaned);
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
