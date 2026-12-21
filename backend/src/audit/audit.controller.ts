import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { User } from '../database/entities.js';
import { AuditService } from './audit.service.js';

@ApiTags('Auditoria')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @ApiOperation({
    summary:
      'Quem fez o quê e quando (ADMIN vê tudo, DEV só as próprias ações)',
  })
  list(@CurrentUser() user: User) {
    return this.audit.listFor(user);
  }
}
