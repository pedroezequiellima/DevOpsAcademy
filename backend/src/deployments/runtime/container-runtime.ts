import type { Application } from '../../database/entities.js';

/**
 * Contrato com a camada de infraestrutura (Docker / K3s na VPS).
 *
 * O backend só decide O QUE publicar; quem sabe COMO colocar o container no
 * ar é a implementação desta classe. Hoje usamos SimulatedContainerRuntime.
 * A dupla de Infra cria a implementação real (ex.: DockerContainerRuntime,
 * usando a API do Docker ou do Kubernetes) e troca em deployments.module.ts.
 */
export abstract class ContainerRuntime {
  /**
   * Sobe (ou substitui) o container da aplicação com a imagem informada.
   * Deve lançar erro se o container não subir: o deploy vira FAILED.
   * `env` traz as variáveis já descriptografadas: não escreva em log.
   */
  abstract deploy(
    app: Application,
    imageTag: string,
    env: Record<string, string>,
  ): Promise<void>;

  /** Últimas `lines` linhas de log do container da aplicação. */
  abstract logs(app: Application, lines: number): Promise<string[]>;
}
