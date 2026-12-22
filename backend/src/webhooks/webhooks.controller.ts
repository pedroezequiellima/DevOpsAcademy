import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
  type RawBodyRequest,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Public } from '@nestjs/authentication';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { Env } from '../config/env.js';
import { isValidSignature } from './webhook-signature.js';
import { githubWebhookSchema } from './webhooks.schemas.js';
import { WebhooksService } from './webhooks.service.js';

@ApiTags('Webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly webhooks: WebhooksService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * Público (sem login), mas protegido por assinatura: só quem conhece o
   * WEBHOOK_SECRET consegue disparar um deploy. A assinatura é conferida ANTES
   * de olhar o conteúdo do corpo.
   */
  @Public()
  @Post('github')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Chamado pelo GitHub Actions quando uma nova imagem está no GHCR',
  })
  @ApiHeader({
    name: 'X-Hub-Signature-256',
    description: 'sha256=<HMAC-SHA256 do corpo com o WEBHOOK_SECRET>',
  })
  github(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-hub-signature-256') signature?: string,
  ) {
    const secret = this.config.get('WEBHOOK_SECRET', { infer: true });
    if (!isValidSignature(secret, req.rawBody, signature)) {
      throw new UnauthorizedException('Assinatura do webhook inválida');
    }
    const parsed = githubWebhookSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      );
    }
    return this.webhooks.handleGithub(parsed.data);
  }
}
