import { z } from 'zod';
import { imageTagSchema } from '../deployments/deployments.schemas.js';

/**
 * Corpo que o GitHub Actions #2 envia depois de publicar a imagem no GHCR.
 * No workflow os valores vêm de: ${{ github.repository }}, ${{ github.ref_name }}
 * e a imagem etiquetada com ${{ github.sha }}.
 */
export const githubWebhookSchema = z.object({
  repository: z
    .string()
    .regex(
      /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/,
      'Use o formato dono/repositorio',
    ),
  branch: z.string().min(1).max(100),
  imageTag: imageTagSchema,
});
export type GithubWebhookPayload = z.infer<typeof githubWebhookSchema>;
