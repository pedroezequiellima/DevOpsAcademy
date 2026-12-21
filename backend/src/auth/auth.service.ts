import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { User } from '../database/entities.js';
import { UniqueConstraintError } from '../database/errors.js';
import { UsersRepository } from '../database/repositories.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** O primeiro usuário cadastrado vira ADMIN; os demais entram como DEV. */
  async register(input: RegisterInput): Promise<User> {
    const role = (await this.users.count()) === 0 ? 'ADMIN' : 'DEV';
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
