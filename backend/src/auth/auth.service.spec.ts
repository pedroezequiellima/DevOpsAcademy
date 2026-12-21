import type { ConfigService } from '@nestjs/config';
import { PasswordHasher, type TokenService } from '@nestjs/authentication';
import type { Env } from '../config/env.js';
import type { User } from '../database/entities.js';
import { InMemoryUsersRepository } from '../database/in-memory/in-memory.repositories.js';
import { InMemoryStore } from '../database/in-memory/in-memory.store.js';
import { AuthService } from './auth.service.js';

function makeService(env: Partial<Env>) {
  const config = {
    get: (key: keyof Env) => ({ NODE_ENV: 'development', ...env })[key],
  } as unknown as ConfigService<Env, true>;
  return new AuthService(
    new InMemoryUsersRepository(new InMemoryStore()),
    new PasswordHasher({ logN: 10 }),
    {} as TokenService,
    config,
  );
}

const input = (email: string) => ({
  name: 'Fulano',
  email,
  password: 'senha-forte-123',
});

describe('AuthService - regras de cadastro', () => {
  it('primeiro usuário vira ADMIN, os seguintes DEV (cadastro aberto em dev)', async () => {
    const auth = makeService({});
    expect((await auth.register(input('a@t.com'), null)).role).toBe('ADMIN');
    expect((await auth.register(input('b@t.com'), null)).role).toBe('DEV');
  });

  it('com ADMIN_EMAIL, só esse e-mail pode ser o primeiro', async () => {
    const auth = makeService({ ADMIN_EMAIL: 'chefe@t.com' });
    await expect(auth.register(input('intruso@t.com'), null)).rejects.toThrow(
      /reservado/,
    );
    expect((await auth.register(input('chefe@t.com'), null)).role).toBe(
      'ADMIN',
    );
  });

  it('em produção o cadastro fica fechado: só ADMIN logado cria contas', async () => {
    const auth = makeService({
      NODE_ENV: 'production',
      ADMIN_EMAIL: 'chefe@t.com',
    });
    const admin = await auth.register(input('chefe@t.com'), null);
    await expect(auth.register(input('x@t.com'), null)).rejects.toThrow(
      /Cadastro fechado/,
    );

    const dev = await auth.register(input('dev@t.com'), admin);
    expect(dev.role).toBe('DEV');
    // um DEV logado também não pode criar contas
    await expect(auth.register(input('y@t.com'), dev as User)).rejects.toThrow(
      /Cadastro fechado/,
    );
  });

  it('ALLOW_PUBLIC_REGISTRATION=true reabre o cadastro mesmo em produção', async () => {
    const auth = makeService({
      NODE_ENV: 'production',
      ADMIN_EMAIL: 'chefe@t.com',
      ALLOW_PUBLIC_REGISTRATION: 'true',
    });
    await auth.register(input('chefe@t.com'), null);
    expect((await auth.register(input('x@t.com'), null)).role).toBe('DEV');
  });
});
