import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Authenticate, CurrentUser, Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { User } from '../database/entities.js';
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from './auth.schemas.js';
import { AuthService } from './auth.service.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Login opcional: anônimo pode se cadastrar se o cadastro estiver aberto;
  // com cadastro fechado, só um ADMIN logado cria contas.
  @Authenticate({ optional: true })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Cadastra um usuário (o primeiro vira ADMIN; com cadastro fechado, só ADMIN cadastra)',
  })
  register(
    @Body({ schema: registerSchema }) body: RegisterInput,
    @CurrentUser() caller: User | null,
  ) {
    return this.auth.register(body, caller);
  }

  @Public()
  // Contra força bruta: no máximo 5 tentativas por minuto por IP.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Faz login e devolve o token JWT' })
  login(@Body({ schema: loginSchema }) body: LoginInput) {
    return this.auth.login(body);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dados do usuário logado' })
  me(@CurrentUser() user: User) {
    return user;
  }
}
