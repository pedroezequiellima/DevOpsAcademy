import { Injectable, NotFoundException } from '@nestjs/common';
import { normalizeRepoUrl } from '../applications/applications.schemas.js';
import { ApplicationsRepository } from '../database/repositories.js';
import { DeploymentsService } from '../deployments/deployments.service.js';
import type { GithubWebhookPayload } from './webhooks.schemas.js';

@Injectable()
export class WebhooksService {
  constructor(
    private readonly apps: ApplicationsRepository,
    private readonly deployments: DeploymentsService,
  ) {}

  /** Faz o deploy da nova imagem em todas as aplicações ligadas a esse repo + branch. */
  async handleGithub(payload: GithubWebhookPayload) {
    const repoUrl = normalizeRepoUrl(
      `https://github.com/${payload.repository}`,
    );
    const apps = await this.apps.findByRepo(repoUrl, payload.branch);
    if (apps.length === 0) {
      throw new NotFoundException(
        `Nenhuma aplicação cadastrada para ${payload.repository} na branch ${payload.branch}`,
      );
    }
    const deployments = [];
    for (const app of apps) {
      deployments.push(
        await this.deployments.deploy(
          app,
          payload.imageTag,
          'github-actions',
          'DEPLOY',
        ),
      );
    }
    return { deployments };
  }
}
