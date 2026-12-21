import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApplicationsService } from '../applications/applications.service.js';
import { allowedImagePrefixes, type Env } from '../config/env.js';
import { AuditService, type Actor } from '../audit/audit.service.js';
import type { Application, Deployment, User } from '../database/entities.js';
import { DeploymentsRepository } from '../database/repositories.js';
import { EnvVarsService } from '../env-vars/env-vars.service.js';
import { ContainerRuntime } from './runtime/container-runtime.js';

@Injectable()
export class DeploymentsService {
  private readonly logger = new Logger(DeploymentsService.name);

  constructor(
    private readonly deployments: DeploymentsRepository,
    private readonly applications: ApplicationsService,
    private readonly envVars: EnvVarsService,
    private readonly runtime: ContainerRuntime,
    private readonly audit: AuditService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async history(user: User, applicationId: string) {
    await this.applications.getAccessible(user, applicationId);
    return this.deployments.listByApplication(applicationId);
  }

  /** Deploy manual pelo painel (o automático vem pelo webhook). */
  async deployByUser(user: User, applicationId: string, imageTag: string) {
    const app = await this.applications.getAccessible(user, applicationId);
    return this.deploy(app, imageTag, user, 'DEPLOY');
  }

  /**
   * Volta para uma versão anterior que funcionou.
   * - Com `deploymentId`: volta exatamente para aquele deploy (precisa ter sido SUCCESS).
   * - Sem: volta para o último deploy SUCCESS com imagem diferente da atual.
   * O rollback é registrado como um novo deploy, então o histórico nunca é apagado.
   */
  async rollback(user: User, applicationId: string, deploymentId?: string) {
    const app = await this.applications.getAccessible(user, applicationId);
    const target = await this.findRollbackTarget(app.id, deploymentId);
    return this.deploy(app, target.imageTag, user, 'ROLLBACK');
  }

  async logs(user: User, applicationId: string, lines: number) {
    const app = await this.applications.getAccessible(user, applicationId);
    return { lines: await this.runtime.logs(app, lines) };
  }

  /**
   * Coração do deploy: registra PENDING, entrega imagem + variáveis ao runtime
   * e marca SUCCESS ou FAILED. Usado pelo painel, pelo rollback e pelo webhook.
   */
  async deploy(
    app: Application,
    imageTag: string,
    actor: Actor,
    action: 'DEPLOY' | 'ROLLBACK',
  ) {
    // Só publica imagens do registry permitido (ex.: ghcr.io/terabits/),
    // para ninguém rodar uma imagem qualquer da internet no nosso servidor.
    const prefixes = allowedImagePrefixes({
      ALLOWED_IMAGE_PREFIXES: this.config.get('ALLOWED_IMAGE_PREFIXES', {
        infer: true,
      }),
    });
    if (!prefixes.some((prefix) => imageTag.toLowerCase().startsWith(prefix))) {
      throw new BadRequestException(
        `Imagem não permitida. Use uma imagem que comece com: ${prefixes.join(', ')}`,
      );
    }

    const deployment = await this.deployments.create({
      applicationId: app.id,
      imageTag,
      status: 'PENDING',
    });

    let status: Deployment['status'] = 'SUCCESS';
    try {
      const env = await this.envVars.decryptedFor(app.id);
      await this.runtime.deploy(app, imageTag, env);
    } catch (error) {
      status = 'FAILED';
      // Só a mensagem: nunca logar o objeto inteiro (poderia conter variáveis).
      this.logger.warn(
        `Deploy ${deployment.id} de ${app.name} falhou: ${(error as Error).message}`,
      );
    }

    const finished = (await this.deployments.updateStatus(
      deployment.id,
      status,
    )) ?? {
      ...deployment,
      status,
    };
    const verb = action === 'ROLLBACK' ? 'Rollback' : 'Deploy';
    await this.audit.record(
      actor,
      action,
      `${verb} de "${app.name}" para ${imageTag}: ${status}`,
    );
    return finished;
  }

  private async findRollbackTarget(
    applicationId: string,
    deploymentId?: string,
  ) {
    const history = await this.deployments.listByApplication(applicationId);
    if (deploymentId) {
      const chosen = history.find((d) => d.id === deploymentId);
      if (!chosen)
        throw new NotFoundException('Deploy não encontrado nesta aplicação');
      if (chosen.status !== 'SUCCESS') {
        throw new ConflictException(
          'Só é possível voltar para um deploy que deu certo (SUCCESS)',
        );
      }
      return chosen;
    }
    const successes = history.filter((d) => d.status === 'SUCCESS');
    const current = successes[0];
    const previous = successes.find((d) => d.imageTag !== current?.imageTag);
    if (!current || !previous) {
      throw new ConflictException(
        'Não existe uma versão anterior estável para voltar',
      );
    }
    return previous;
  }
}
