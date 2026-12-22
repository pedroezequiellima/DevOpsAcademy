import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { idSchema } from '../common/id-param.js';
import type { User } from '../database/entities.js';
import {
  createDeploymentSchema,
  logsQuerySchema,
  rollbackSchema,
  type CreateDeploymentInput,
  type RollbackInput,
} from './deployments.schemas.js';
import { DeploymentsService } from './deployments.service.js';

@ApiTags('Deploys')
@ApiBearerAuth()
@Controller('applications/:applicationId')
export class DeploymentsController {
  constructor(private readonly deployments: DeploymentsService) {}

  @Get('deployments')
  @ApiOperation({ summary: 'Histórico de deploys (mais novo primeiro)' })
  history(
    @CurrentUser() user: User,
    @Param('applicationId', { schema: idSchema }) applicationId: string,
  ) {
    return this.deployments.history(user, applicationId);
  }

  @Post('deployments')
  @ApiOperation({
    summary: 'Deploy manual de uma imagem já publicada no registry',
  })
  deploy(
    @CurrentUser() user: User,
    @Param('applicationId', { schema: idSchema }) applicationId: string,
    @Body({ schema: createDeploymentSchema }) body: CreateDeploymentInput,
  ) {
    return this.deployments.deployByUser(user, applicationId, body.imageTag);
  }

  @Post('rollback')
  @ApiOperation({
    summary:
      'Volta para a versão estável anterior (ou para um deploy específico)',
  })
  rollback(
    @CurrentUser() user: User,
    @Param('applicationId', { schema: idSchema }) applicationId: string,
    @Body({ schema: rollbackSchema }) body: RollbackInput,
  ) {
    return this.deployments.rollback(user, applicationId, body.deploymentId);
  }

  @Get('logs')
  @ApiOperation({ summary: 'Últimas linhas de log do container' })
  logs(
    @CurrentUser() user: User,
    @Param('applicationId', { schema: idSchema }) applicationId: string,
    @Query('lines', { schema: logsQuerySchema }) lines: number,
  ) {
    return this.deployments.logs(user, applicationId, lines);
  }
}
