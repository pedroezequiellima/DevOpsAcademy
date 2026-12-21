# Ligando o backend no PostgreSQL (Prisma)

Este guia é para a pessoa responsável pelo banco de dados.

## Situação atual

O backend já funciona inteiro, só que guardando os dados **em memória**. Ele nunca acessa os dados diretamente: tudo passa por 5 classes-contrato, definidas em [src/database/repositories.ts](../src/database/repositories.ts):

| Contrato | Tabela |
|---|---|
| `UsersRepository` | `users` |
| `ApplicationsRepository` | `applications` |
| `EnvVarsRepository` | `env_vars` |
| `DeploymentsRepository` | `deployments` |
| `AuditLogsRepository` | `audit_logs` |

**Sua tarefa:**
1. Criar uma versão de cada contrato usando Prisma.
2. Trocar o vínculo em [src/database/database.module.ts](../src/database/database.module.ts).

Mais nada no backend precisa mudar.

O formato de cada tabela está em [src/database/entities.ts](../src/database/entities.ts). A implementação em memória ([src/database/in-memory/](../src/database/in-memory/)) serve de **exemplo do comportamento esperado**.

---

## Passo 1: subir o PostgreSQL com Docker

Crie `backend/docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: terabits
      POSTGRES_PASSWORD: terabits
      POSTGRES_DB: terabits_deploy
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

```bash
docker compose up -d
```

O `DATABASE_URL` do `.env.example` já aponta para esse banco.

## Passo 2: instalar o Prisma

```bash
npm i -D prisma
npm i @prisma/client
npx prisma init
```

> O jeito de configurar o Prisma muda entre versões (driver adapter, `prisma.config.ts`, pasta de saída do client). Siga a doc oficial da versão instalada: https://www.prisma.io/docs. Os **models** abaixo valem para qualquer versão.

## Passo 3: `schema.prisma` (as 5 tabelas)

Esta é uma sugestão que bate exatamente com o contrato:
- no código, camelCase
- no banco, snake_case, via `@map`

```prisma
enum Role {
  ADMIN
  DEV
}

enum DeploymentStatus {
  PENDING
  SUCCESS
  FAILED
}

enum AuditAction {
  APP_CREATED
  APP_UPDATED
  APP_DELETED
  ENV_VAR_SET
  ENV_VAR_DELETED
  DEPLOY
  ROLLBACK
}

model User {
  id           String        @id @default(uuid()) @db.Uuid
  name         String
  email        String        @unique
  passwordHash String        @map("senha")
  role         Role          @default(DEV) @map("cargo")
  createdAt    DateTime      @default(now()) @map("created_at")
  applications Application[]

  @@map("users")
}

model Application {
  id          String       @id @default(uuid()) @db.Uuid
  name        String       @unique
  repoUrl     String       @map("repo_url")
  branch      String       @default("main")
  port        Int          @map("porta")
  domain      String?      @unique @map("dominio")
  userId      String       @map("user_id") @db.Uuid
  user        User         @relation(fields: [userId], references: [id])
  createdAt   DateTime     @default(now()) @map("created_at")
  updatedAt   DateTime     @updatedAt @map("updated_at")
  envVars     EnvVar[]
  deployments Deployment[]

  @@index([repoUrl, branch])
  @@map("applications")
}

model EnvVar {
  id            String      @id @default(uuid()) @db.Uuid
  key           String      @map("chave")
  value         String      @map("valor") // SEMPRE o texto criptografado
  applicationId String      @map("application_id") @db.Uuid
  application   Application @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  createdAt     DateTime    @default(now()) @map("created_at")
  updatedAt     DateTime    @updatedAt @map("updated_at")

  @@unique([applicationId, key])
  @@map("env_vars")
}

model Deployment {
  id            String           @id @default(uuid()) @db.Uuid
  imageTag      String           @map("image_tag")
  status        DeploymentStatus
  applicationId String           @map("application_id") @db.Uuid
  application   Application      @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  createdAt     DateTime         @default(now()) @map("data")

  @@index([applicationId, createdAt])
  @@map("deployments")
}

model AuditLog {
  id        String      @id @default(uuid()) @db.Uuid
  user      String      @map("usuario")
  action    AuditAction @map("acao")
  details   String      @map("detalhes")
  createdAt DateTime    @default(now()) @map("data_hora")

  @@index([createdAt])
  @@map("audit_logs")
}
```

Pontos importantes desse schema:
- `onDelete: Cascade`: apagar uma aplicação apaga as variáveis e os deploys dela. O contrato `ApplicationsRepository.delete` exige isso.
- `audit_logs.usuario` é texto (e-mail ou `github-actions`), **sem** chave estrangeira. Assim o histórico continua existindo mesmo se o usuário for removido.

```bash
npx prisma migrate dev --name init
```

## Passo 4: `PrismaService`

`src/database/prisma/prisma.service.ts`. A forma exata do construtor depende da versão do Prisma (driver adapter):

```ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

## Passo 5: implementar os repositórios

Exemplo com `users`, em `src/database/prisma/prisma-users.repository.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { User } from '../entities.js';
import { UniqueConstraintError } from '../errors.js';
import { UsersRepository, type CreateUserData } from '../repositories.js';
import { PrismaService } from './prisma.service.js';

// Campos que podem sair do repositório (NUNCA o passwordHash)
const publicFields = { id: true, name: true, email: true, role: true, createdAt: true } as const;

@Injectable()
export class PrismaUsersRepository extends UsersRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(data: CreateUserData): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: { ...data, email: data.email.toLowerCase() },
        select: publicFields,
      });
    } catch (e) {
      throw toDomainError(e);
    }
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id }, select: publicFields });
  }

  async findCredentials(email: string) {
    const row = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!row) return null;
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  count() {
    return this.prisma.user.count();
  }
}

/** Converte "valor duplicado" do Prisma (P2002) no erro que os services entendem. */
export function toDomainError(e: unknown) {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
    const target = e.meta?.target;
    const field = Array.isArray(target) ? String(target[0]) : String(target ?? 'unknown');
    return new UniqueConstraintError(field.includes('dominio') || field.includes('domain') ? 'domain' : field.includes('email') ? 'email' : 'name');
  }
  return e;
}
```

### Regras que cada repositório precisa seguir

Os services dependem disso:

| Regra | Onde importa |
|---|---|
| Valor único duplicado lança `UniqueConstraintError('email' \| 'name' \| 'domain')` | Cadastro de usuário e de app viram `409` |
| "Não encontrado" retorna `null` (ou `false` no delete), nunca lança erro | `findById`, `update`, `updateStatus`, `delete` |
| `UsersRepository` nunca devolve `passwordHash`, exceto em `findCredentials` | Segurança |
| E-mails salvos e buscados em minúsculas | Login |
| `deployments.listByApplication` e `auditLogs.list` vêm **do mais novo para o mais antigo** (`orderBy: { createdAt: 'desc' }`) | O rollback usa essa ordem |
| `envVars.upsert`: cria ou atualiza pela dupla (`applicationId`, `key`) | `prisma.envVar.upsert({ where: { applicationId_key: {...} } })` |
| `envVars.listByApplication` vem ordenado por `key` | Exibição no painel |
| `applications.update` com `domain: null` limpa o domínio | PATCH |

## Passo 6: trocar o vínculo

Em [src/database/database.module.ts](../src/database/database.module.ts):

```ts
providers: [
  PrismaService,
  { provide: UsersRepository, useClass: PrismaUsersRepository },
  { provide: ApplicationsRepository, useClass: PrismaApplicationsRepository },
  // ...os outros 3
],
```

Pode trocar **um por vez**: dá pra ter `users` no Prisma e o resto ainda em memória. Nesse caso mantenha o `InMemoryStore` nos providers enquanto algum repositório em memória ainda estiver em uso.

## Passo 7: conferir

```bash
npm run build
npm run test:e2e   # o fluxo completo tem que continuar passando
```

O teste e2e sobe o `AppModule` real. Com o Prisma ligado, ele vai usar o banco do `DATABASE_URL`, e os dados de um teste ficam pro próximo. O ideal é usar um banco só de testes e limpar as tabelas no `beforeEach`.
