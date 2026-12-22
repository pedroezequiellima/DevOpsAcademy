import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { publicRegistrationAllowed, type Env } from '../config/env.js';
import type { Role, User } from '../database/entities.js';
import { UniqueConstraintError } from '../database/errors.js';
import { UsersRepository } from '../database/repositories.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * Regras de cadastro:
   * - Primeiro usuário vira ADMIN. Se ADMIN_EMAIL estiver definido, só esse e-mail pode ser o primeiro.
   * - Depois: cadastro aberto (vira DEV) só se ALLOW_PUBLIC_REGISTRATION permitir;
   *   senão, só um ADMIN logado (`caller`) cadastra novos usuários.
   */
  async register(input: RegisterInput, caller: User | null): Promise<User> {
    const role = await this.roleForNewUser(input.email, caller);
    try {
      return await this.users.create({
        name: input.name,
        email: input.email,
        role,
        passwordHash: await this.passwordHasher.hash(input.password),
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ConflictException('E-mail já cadastrado');
      }
      throw error;
    }
  }

  private async roleForNewUser(
    email: string,
    caller: User | null,
  ): Promise<Role> {
    if ((await this.users.count()) === 0) {
      const adminEmail = this.config.get('ADMIN_EMAIL', { infer: true });
      if (adminEmail && email !== adminEmail) {
        throw new ForbiddenException(
          'O primeiro cadastro é reservado ao e-mail do administrador',
        );
      }
      return 'ADMIN';
    }
    if (
      caller?.role === 'ADMIN' ||
      publicRegistrationAllowed({
        NODE_ENV: this.config.get('NODE_ENV', { infer: true }),
        ALLOW_PUBLIC_REGISTRATION: this.config.get(
          'ALLOW_PUBLIC_REGISTRATION',
          { infer: true },
        ),
      })
    ) {
      return 'DEV';
    }
    throw new ForbiddenException(
      'Cadastro fechado: peça a um ADMIN para criar sua conta',
    );
  }

  async login(input: LoginInput) {
    const found = await this.users.findCredentials(input.email.toLowerCase());
    // Sempre confere a senha, mesmo se o e-mail não existir: assim o tempo de
    // resposta não denuncia quais e-mails estão cadastrados.
    const valid = await this.passwordHasher.verify(
      input.password,
      found?.passwordHash,
    );
    if (!valid || !found) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }
    const { accessToken, expiresIn } = await this.tokens.issue(found.user.id, {
      method: 'password',
    });
    return { accessToken, expiresIn, user: found.user };
  }
}
