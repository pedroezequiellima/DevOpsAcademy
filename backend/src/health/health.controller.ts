import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  /** Usado pelo Docker/K3s e pelo monitoramento para saber se a API está de pé. */
  @Public()
  @Get()
  @ApiOperation({ summary: 'Verifica se a API está no ar' })
  check() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
