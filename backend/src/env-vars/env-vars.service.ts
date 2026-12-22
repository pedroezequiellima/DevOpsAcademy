import { Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationsService } from '../applications/applications.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { EnvVar, User } from '../database/entities.js';
import { EnvVarsRepository } from '../database/repositories.js';
import { SecretBox } from './secret-box.js';

/** O que a API devolve: nunca o valor, só a chave e datas. */
export interface EnvVarView {
  id: string;
  key: string;
  value: '********';
  updatedAt: Date;
}

const toView = (env: EnvVar): EnvVarView => ({
  id: env.id,
  key: env.key,
  value: '********',
  updatedAt: env.updatedAt,
});

@Injectable()
export class EnvVarsService {
  constructor(
    private readonly envVars: EnvVarsRepository,
    private readonly applications: ApplicationsService,
    private readonly secretBox: SecretBox,
    private readonly audit: AuditService,
  ) {}

  async list(user: User, applicationId: string): Promise<EnvVarView[]> {
    await this.applications.getAccessible(user, applicationId);
    return (await this.envVars.listByApplication(applicationId)).map(toView);
  }

  async set(
    user: User,
    applicationId: string,
    key: string,
    value: string,
  ): Promise<EnvVarView> {
    const app = await this.applications.getAccessible(user, applicationId);
    const encrypted = this.secretBox.encrypt(applicationId, key, value);
    const saved = await this.envVars.upsert(applicationId, key, encrypted);
    await this.audit.record(
      user,
      'ENV_VAR_SET',
      `Variável ${key} definida em "${app.name}"`,
    );
    return toView(saved);
  }

  async remove(user: User, applicationId: string, key: string) {
    const app = await this.applications.getAccessible(user, applicationId);
    if (!(await this.envVars.delete(applicationId, key))) {
      throw new NotFoundException('Variável não encontrada');
    }
    await this.audit.record(
      user,
      'ENV_VAR_DELETED',
      `Variável ${key} removida de "${app.name}"`,
    );
  }

  /**
   * Valores ABERTOS, só para entregar ao container no momento do deploy.
   * Nunca devolva isso numa resposta HTTP nem escreva em log.
   */
  async decryptedFor(applicationId: string): Promise<Record<string, string>> {
    const result: Record<string, string> = {};
    for (const env of await this.envVars.listByApplication(applicationId)) {
      result[env.key] = this.secretBox.decrypt(
        applicationId,
        env.key,
        env.value,
      );
    }
    return result;
  }
}
