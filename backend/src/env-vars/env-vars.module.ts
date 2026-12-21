import { Module } from '@nestjs/common';
import { ApplicationsModule } from '../applications/applications.module.js';
import { EnvVarsController } from './env-vars.controller.js';
import { EnvVarsService } from './env-vars.service.js';
import { SecretBox } from './secret-box.js';

@Module({
  imports: [ApplicationsModule],
  controllers: [EnvVarsController],
  providers: [EnvVarsService, SecretBox],
  exports: [EnvVarsService],
})
export class EnvVarsModule {}
