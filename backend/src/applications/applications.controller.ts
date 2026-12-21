import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { idSchema } from '../common/id-param.js';
import type { User } from '../database/entities.js';
import {
  createApplicationSchema,
  updateApplicationSchema,
  type CreateApplicationInput,
  type UpdateApplicationInput,
} from './applications.schemas.js';
import { ApplicationsService } from './applications.service.js';

@ApiTags('Aplicações')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Post()
  @ApiOperation({ summary: 'Cadastra uma aplicação' })
  create(
    @CurrentUser() user: User,
    @Body({ schema: createApplicationSchema }) body: CreateApplicationInput,
  ) {
    return this.applications.create(user, body);
  }

  @Get()
  @ApiOperation({ summary: 'Lista as aplicações do usuário (ADMIN vê todas)' })
  list(@CurrentUser() user: User) {
    return this.applications.list(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhes de uma aplicação' })
  get(
    @CurrentUser() user: User,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.applications.getAccessible(user, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Altera campos de uma aplicação' })
  update(
    @CurrentUser() user: User,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: updateApplicationSchema }) body: UpdateApplicationInput,
  ) {
    return this.applications.update(user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Remove a aplicação (e suas variáveis e histórico de deploys)',
  })
  async remove(
    @CurrentUser() user: User,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    await this.applications.remove(user, id);
  }
}
