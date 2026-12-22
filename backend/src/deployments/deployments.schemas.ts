import { z } from 'zod';

/**
 * Referência de imagem com tag obrigatória, ex.:
 *   ghcr.io/terabits/minha-api:3f2a1bc
 * A tag é imutável (o SHA do commit), é isso que permite o rollback.
 */
export const imageTagSchema = z
  .string()
  .trim()
  .max(300)
  .regex(
    /^[a-z0-9]+([._\-/:][a-z0-9]+)*:[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/,
    'Informe a imagem com tag, ex.: ghcr.io/terabits/minha-api:3f2a1bc',
  );

export const createDeploymentSchema = z.object({ imageTag: imageTagSchema });
export type CreateDeploymentInput = z.infer<typeof createDeploymentSchema>;

export const rollbackSchema = z.object({ deploymentId: z.uuid().optional() });
export type RollbackInput = z.infer<typeof rollbackSchema>;

export const logsQuerySchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(1000)
  .default(100);
