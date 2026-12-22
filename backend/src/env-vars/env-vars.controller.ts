import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Put,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { idSchema } from '../common/id-param.js';
import type { User } from '../database/entities.js';
import { EnvVarsService } from './env-vars.service.js';

const keySchema = z
  .string()
  .regex(
    /^[A-Z_][A-Z0-9_]{0,99}$/,
    'Use letras MAIÚSCULAS, números e _ (ex.: DATABASE_URL)',
  );

const setEnvVarSchema = z.object({ value: z.string().max(10_000) });

@ApiTags('Variáveis de ambiente')
@ApiBearerAuth()
@Controller('applications/:applicationId/env-vars')
export class EnvVarsController {
  constructor(private readonly envVars: EnvVarsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista as variáveis (os valores vêm mascarados)' })
  list(
    @CurrentUser() user: User,
    @Param('applicationId', { schema: idSchema }) applicationId: string,
  ) {
    return this.envVars.list(user, applicationId);
  }

  @Put(':key')
  @ApiOperation({
    summary: 'Cria ou atualiza uma variável (salva criptografada)',
  })
  set(
    @CurrentUser() user: User,
    @Param('applicationId', { schema: idSchema }) applicationId: string,
    @Param('key', { schema: keySchema }) key: string,
    @Body({ schema: setEnvVarSchema }) body: z.infer<typeof setEnvVarSchema>,
  ) {
    return this.envVars.set(user, applicationId, key, body.value);
  }

  @Delete(':key')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove uma variável' })
  async remove(
    @CurrentUser() user: User,
    @Param('applicationId', { schema: idSchema }) applicationId: string,
    @Param('key', { schema: keySchema }) key: string,
  ) {
    await this.envVars.remove(user, applicationId, key);
  }
}
