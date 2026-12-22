import { Injectable, Logger } from '@nestjs/common';
import type { Application } from '../../database/entities.js';
import { ContainerRuntime } from './container-runtime.js';

/**
 * Runtime de mentira: não sobe container nenhum, só registra linhas de log.
 * Serve para o backend e o frontend funcionarem antes da VPS estar pronta.
 *
 * Para testar falhas: uma imagem cuja tag termina em ":fail"
 * (ex.: ghcr.io/terabits/app:fail) simula um deploy que quebra.
 */
@Injectable()
export class SimulatedContainerRuntime extends ContainerRuntime {
  private readonly logger = new Logger(SimulatedContainerRuntime.name);
  private readonly logsByApp = new Map<string, string[]>();

  async deploy(
    app: Application,
    imageTag: string,
    env: Record<string, string>,
  ): Promise<void> {
    this.append(app, `[simulado] Baixando imagem ${imageTag}`);
    // Só os NOMES das variáveis vão para o log, nunca os valores.
    this.append(
      app,
      `[simulado] Variáveis: ${Object.keys(env).join(', ') || '(nenhuma)'}`,
    );
    if (imageTag.endsWith(':fail')) {
      this.append(app, `[simulado] ERRO: container saiu com código 1`);
      throw new Error('Container não subiu (falha simulada)');
    }
    this.append(
      app,
      `[simulado] Container "${app.name}" no ar na porta ${app.port}`,
    );
    this.logger.log(`Deploy simulado de ${app.name} -> ${imageTag}`);
  }

  async logs(app: Application, lines: number): Promise<string[]> {
    return (this.logsByApp.get(app.id) ?? []).slice(-lines);
  }

  private append(app: Application, line: string) {
    const list = this.logsByApp.get(app.id) ?? [];
    list.push(`${new Date().toISOString()} ${line}`);
    if (list.length > 1000) list.splice(0, list.length - 1000);
    this.logsByApp.set(app.id, list);
  }
}
