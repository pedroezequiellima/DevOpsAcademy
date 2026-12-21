import { z } from 'zod';

/** https://github.com/dono/repo(.git) -> https://github.com/dono/repo (minúsculo) */
export function normalizeRepoUrl(url: string): string {
  return url
    .trim()
    .toLowerCase()
    .replace(/\/+$/, '')
    .replace(/\.git$/, '');
}

const name = z
  .string()
  .trim()
  .regex(
    /^[a-z0-9]([a-z0-9-]{1,48}[a-z0-9])$/,
    'Use de 3 a 50 caracteres: letras minúsculas, números e hífen (sem hífen no começo/fim)',
  );

const repoUrl = z
  .string()
  .trim()
  .regex(
    /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+?(\.git)?\/?$/,
    'Informe a URL HTTPS de um repositório do GitHub (https://github.com/dono/repo)',
  )
  .transform(normalizeRepoUrl);

const branch = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^(?!-)(?!.*\.\.)[A-Za-z0-9._/-]+$/, 'Nome de branch inválido');

const port = z.number().int().min(1).max(65535);

const domain = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(
    /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
    'Domínio inválido (ex.: minha-api.terabits.com.br)',
  );

export const createApplicationSchema = z.object({
  name,
  repoUrl,
  branch: branch.default('main'),
  port,
  domain: domain
    .nullable()
    .optional()
    .transform((v) => v ?? null),
});
export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;

/** Todos os campos opcionais; o que vier precisa ser válido (null só em domain). */
export const updateApplicationSchema = z
  .object({ name, repoUrl, branch, port, domain: domain.nullable() })
  .partial()
  .refine(
    (v) => Object.keys(v).length > 0,
    'Envie pelo menos um campo para alterar',
  );
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
