import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { User } from '../database/entities.js';
import { UsersRepository } from '../database/repositories.js';

/**
 * Lê o header `Authorization: Bearer <token>` de cada requisição,
 * valida o token e carrega o usuário do banco.
 * Carregamos do banco toda vez para que mudança de cargo ou usuário
 * removido valham na hora (o cargo não fica guardado dentro do token).
 */
@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  validate({ sub }: JwtClaims) {
    return sub ? this.users.findById(sub) : null;
  }
}
