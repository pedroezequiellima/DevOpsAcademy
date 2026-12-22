import { Module } from '@nestjs/common';
import { ApplicationsModule } from '../applications/applications.module.js';
import { EnvVarsModule } from '../env-vars/env-vars.module.js';
import { DeploymentsController } from './deployments.controller.js';
import { DeploymentsService } from './deployments.service.js';
import { ContainerRuntime } from './runtime/container-runtime.js';
import { SimulatedContainerRuntime } from './runtime/simulated-container.runtime.js';

@Module({
  imports: [ApplicationsModule, EnvVarsModule],
  controllers: [DeploymentsController],
  providers: [
    DeploymentsService,
    // Infra: troque pela implementação real (Docker/K3s) quando a VPS estiver pronta.
    { provide: ContainerRuntime, useClass: SimulatedContainerRuntime },
  ],
  exports: [DeploymentsService],
})
export class DeploymentsModule {}
