# Integração com PostgreSQL — registro da execução

Este documento resume tudo o que foi feito para ligar o backend NestJS ao PostgreSQL,
seguindo o [guia de integração](INTEGRACAO-BANCO.md) e as diretrizes de
[segurança](SEGURANCA.md). Toda a implementação ficou concentrada na camada de
banco (`src/database/`), sem alterar services, controllers nem contratos.

---

## 1. Objetivo e escopo

Substituir o armazenamento em memória (`InMemoryStore` + 5 repositórios) por
PostgreSQL via Prisma, preservando integralmente os contratos de
`src/database/repositories.ts` e o comportamento já coberto pelos testes e2e.

Escopo: apenas a infraestrutura local de banco, Prisma, repositórios e isolamento
dos testes. Não houve mudança de regras de negócio, rotas ou validações.

---

## 2. Decisões tomadas

| Decisão | Motivo |
|---|---|
| **Opção C**: parar o PostgreSQL nativo da máquina e rodar Postgres 17 via Docker na porta `5432` | Mantém `DATABASE_URL` inalterado e facilita reproduzir o ambiente |
| **Prisma 6.19.3** (CLI em `devDependencies`, `@prisma/client` em `dependencies`) | É a linha estável compatível 1:1 com o guia (`prisma-client-js`, `prisma init --datasource-provider`, `PrismaService extends PrismaClient`). Prisma 7 exige `prisma.config.ts` + driver adapter; Prisma 8 era RC e já mudava comandos |
| **Não usar `npm audit fix --force`** | Ele sugeria downgrade/upgrade de major do Prisma, saindo do guia; as correções foram feitas com `overrides` compatíveis |
| **`DATABASE_URL` inalterado** | Continua `postgresql://terabits:terabits@localhost:5432/terabits_deploy?schema=public` (o mesmo de `.env.example`); os valores de `POSTGRES_*` no `.env` foram alinhados a ele |
| **Credenciais via `.env` no Compose** (`:?` + interpolação) | Nenhum segredo fixo em arquivo versionado |
| **Formato Prisma 6 no schema** | O `prisma init` gerou formato Prisma 7/8 (`prisma-client`, `output`, `prisma.config.ts`); foi ajustado para `prisma-client-js` sem output customizado, e `prisma.config.ts` + a linha `/generated/prisma` do `.gitignore` foram removidos |
| **Banco separado para e2e** (`terabits_deploy_test`) + limpeza no `beforeEach` | É o ideal recomendado pelo guia: preserva o banco de dev e permite repetir o e2e (o primeiro usuário vira ADMIN) |

---

## 3. Passo 1 — PostgreSQL via Docker

- Serviço nativo do sistema parado; container `backend-postgres-1` (`postgres:17-alpine`) em pé e `healthy`, escutando somente em `127.0.0.1:5432:5432`.
- `backend/docker-compose.yml` (versionável, **sem segredos**):
  - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` lidos de `backend/.env` com `${VAR:?...}` (falha rápida se ausentes);
  - volume nomeado `pgdata:/var/lib/postgresql/data` para persistência local;
  - healthcheck com `pg_isready`, usando `$$POSTGRES_USER`/`$$POSTGRES_DB` para escapar o `$` no Compose.
- `backend/.env` (gitignored) criado a partir de `.env.example`, com `POSTGRES_*` coerentes com o `DATABASE_URL`.

---

## 4. Passo 2 — Prisma 6 e ajustes de dependências

- Instalados `prisma@6.19.3` (dev) e `@prisma/client@6.19.3` (runtime).
- Resolução dos avisos do `npm audit` sem trocar a major do Prisma, via `overrides` em `backend/package.json`:

```json
"overrides": {
  "minimatch": "^11.0.21",
  "tar": "8.1.12",
  "deepmerge-ts": "8.0.3",
  "effect": "3.22.5"
}
```

> `effect@4.2.1` (tentativa anterior) quebrou o CLI com `TypeError: members.map is not a function`; a linha `3.22.5` corrige o advisory mantendo compatibilidade com o Prisma 6. Resultado: `npm audit` = **0 vulnerabilidades**.

- `npx prisma init --datasource-provider postgresql` gerou `prisma/schema.prisma`; o schema foi adaptado ao formato Prisma 6 (`generator client { provider = "prisma-client-js" }`), `prisma.config.ts` foi removido e nenhum `prisma/.env` duplicado foi mantido.

---

## 5. Passo 3 — `schema.prisma` e migration inicial

`backend/prisma/schema.prisma` define os 3 enums (`Role`, `DeploymentStatus`,
`AuditAction`) e as 5 tabelas, com código em `camelCase` e colunas em `snake_case`
via `@map`/`@@map`:

| Model / tabela | Pontos do contrato |
|---|---|
| `User` / `users` | `email` único (backend normaliza para minúsculas), `passwordHash` mapeado para `senha`, `role` → `cargo` |
| `Application` / `applications` | `name` e `domain` únicos (`domain` nullable), `repoUrl`/`branch` indexados, FK para `users` |
| `EnvVar` / `env_vars` | `value` → `valor` `@db.Text` (sempre ciphertext), `@@unique([applicationId, key])`, `onDelete: Cascade` |
| `Deployment` / `deployments` | `createdAt` → `data` `@db.Timestamptz(3)`, índice `(applicationId, createdAt)`, `onDelete: Cascade` |
| `AuditLog` / `audit_logs` | `user` → `usuario` em texto (e-mail ou `"github-actions"`), **sem FK** — o histórico sobrevive a exclusões |

Migration `20261222193907_init` criada e aplicada no `terabits_deploy` com
`npx prisma migrate dev --name init`; Prisma Client gerado em
`node_modules/@prisma/client`. Arquivos gerados (`migration.sql`,
`migration_lock.toml`, `package-lock.json`) **não** foram editados
(desde o início), para preservar os checksums de `_prisma_migrations`.

---

## 6. Passo 4 — `PrismaService`

`backend/src/database/prisma/prisma.service.ts`: `@Injectable()` estendendo
`PrismaClient` e implementando `OnModuleInit`/`OnModuleDestroy`, conectando em
`$connect()` e desconectando em `$disconnect()` junto ao ciclo de vida do Nest.

---

## 7. Passo 5 — 5 repositórios + helper de erros

Implementados em `backend/src/database/prisma/`, usando imports internos com `.js`
(ESM/`nodenext`):

- `errors.ts` — `throwDomainError` converte `P2002` em
  `UniqueConstraintError('email' | 'domain' | 'name')` (os services respondem `409`);
  `isNotFound` identifica `P2025`.
- `users.repository.ts` — `select` de campos públicos nunca devolve `passwordHash`;
  e-mail em minúsculas em `create`/`findCredentials`; somente `findCredentials`
  retorna o hash.
- `applications.repository.ts` — `P2025` → `null` no `update` e `false` no `delete`;
  `P2002` → erro de domínio; `domain: null` limpa o domínio; cascade via banco.
- `env_vars.respositories.ts` — `upsert` pela chave composta `applicationId_key`,
  listagem ordenada por `key`, `delete` via `deleteMany` retornando boolean.
- `deployments.repository.ts` — `listByApplication` do mais novo para o mais antigo
  com `orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]` (desempate estável usado
  pelo rollback); `updateStatus` retorna `null` em `P2025`.
- `audit_logs.ts` — `create` e `list` com filtro opcional por `user` (DEV vê só o
  próprio), ordenação `createdAt`/`id` desc; `user` é texto sem FK.

Regras preservadas do contrato: “não encontrado” sempre `null`/`false` (nunca
lança), unicidade convertida em erro de domínio, ordenações exigidas pelos
services e nenhum vazamento de `passwordHash` ou de valores cifrados.

---

## 8. Passo 6 — ligação no módulo

`backend/src/database/database.module.ts` é o **único** ponto alterado para trocar
a persistência: `InMemoryStore` e os `InMemory*Repository` saíram, entraram
`PrismaService` e os 5 `useClass` com Prisma. `@Global()` e `exports` permanecem
iguais, então nenhum outro módulo precisou mudar.

---

## 9. Passo 7 — isolamento dos testes e2e

1. Banco `terabits_deploy_test` criado no mesmo container Postgres.
2. Migration aplicada nele sem gerar nada novo:

```bash
DATABASE_URL='postgresql://terabits:terabits@localhost:5432/terabits_deploy_test?schema=public' \
  npx prisma migrate deploy
```

   O prefixo define `DATABASE_URL` somente para aquele comando, com prioridade
   sobre o `.env` (que permanece apontando para `terabits_deploy`).
   `migrate deploy` apenas aplica as migrations já existentes — não cria arquivo
   novo, não regenera client, não faz reset e é não-interativo.

3. `backend/vitest.env.ts` ganhou o `DATABASE_URL` do banco de testes; como
   `vitest.config.e2e.ts` usa `env: testEnv` e `process.env` tem prioridade sobre
   o `.env`, o e2e nunca grava no banco de desenvolvimento.
4. `backend/test/platform.e2e-spec.ts`: import do `PrismaService` e limpeza no
   `beforeEach`, **depois** de `await app.init()`, na ordem filhos → pai:
   `auditLog`, `deployment`, `envVar`, `application`, `user` (`deleteMany`).
   O `auditLog` não tem FK, então pode vir em qualquer posição.

---

## 10. Segurança e rotação de chaves

- Verificação do histórico git (sem expor valores): `backend/.env` **nunca** foi
  commitado; `JWT_SECRET` e `ENCRYPTION_KEY` são valores únicos ausentes do git.
  `WEBHOOK_SECRET` e `DATABASE_URL` do `.env` coincidem com os placeholders
  públicos de `.env.example` (credenciais fictícias de dev).
- Novas chaves foram geradas localmente (`crypto.randomBytes(32).toString('hex')`)
  e gravadas **diretamente em `backend/.env`**, sem aparecer no terminal, no
  histórico do shell nem no chat.
- Regras mantidas:
  - `backend/.env` (gitignored): segredos reais de dev; **não** rotacionar
    `ENCRYPTION_KEY` depois de haver dados cifrados (os valores antigos deixam de
    abrir). A rotação foi segura porque os bancos estavam vazios.
  - `backend/vitest.env.ts` (versionado): **somente valores fictícios**; nunca
    recebe as chaves do `.env`. Se a senha local do Postgres mudar, usar
    `process.env.TEST_DATABASE_URL` definida fora do git.
  - `backend/.env.example` (versionado): somente placeholders.

**Lembretes para o time:**
- Se `WEBHOOK_SECRET` for rotacionado, atualizar também o secret no
  **GitHub Actions #2**, senão os webhooks passam a retornar `401`.
- Se a senha do Postgres local for alterada, rodar `ALTER USER ... WITH PASSWORD`
  no container (o `POSTGRES_PASSWORD` do Compose só vale na criação inicial do
  volume) e ajustar `DATABASE_URL` no `.env` + `TEST_DATABASE_URL` fora do git.
- Nunca fazer commit de `backend/.env`.

---

## 11. Comentários no código

Foram adicionados comentários explicativos (sem mudança de comportamento) em:
`docker-compose.yml`, `prisma/schema.prisma`, `prisma.service.ts`, `errors.ts`,
os 5 repositórios, `database.module.ts`, `vitest.env.ts` e
`test/platform.e2e-spec.ts`. Também foi restaurada a quebra de linha final de
`backend/.gitignore`, eliminando uma modificação acidental.

---

## 12. Validação final

Todos os comandos abaixo passaram após a conclusão:

| Comando | Resultado |
|---|---|
| `docker compose ps` | `backend-postgres-1` Up (healthy), `127.0.0.1:5432->5432/tcp` |
| `docker compose config --quiet` | ok |
| `npx prisma validate` | schema válido |
| `npx prisma migrate status` (dev e teste) | `Database schema is up to date!` |
| `npm run build` | ok |
| `npm run lint` | 0 warnings, 0 erros |
| `npm test` | 3 arquivos, 11 testes passando |
| `npm run test:e2e` | 1 arquivo, 4 testes passando (repetível) |
| `npm audit` | `found 0 vulnerabilities` |
| `SELECT count(*) FROM users;` em `terabits_deploy` | `0` (banco de dev intacto) |
| `git status --short` | `.env` ausente; apenas os arquivos desta integração |

---

## 13. Arquivos da entrega

**Criados:** `backend/docker-compose.yml`, `backend/prisma/schema.prisma`,
`backend/prisma/migrations/20261222193907_init/migration.sql`,
`backend/prisma/migrations/migration_lock.toml`,
`backend/src/database/prisma/prisma.service.ts`, `errors.ts`,
`users.repository.ts`, `applications.repository.ts`,
`env_vars.respositories.ts`, `deployments.repository.ts`, `audit_logs.ts`,
e este documento.

**Alterados:** `backend/package.json`, `backend/package-lock.json`,
`backend/src/database/database.module.ts`, `backend/vitest.env.ts`,
`backend/test/platform.e2e-spec.ts`.

**Gerados pelo Prisma/npm (não editados):** `migration.sql`,
`migration_lock.toml`, `package-lock.json`, `node_modules/@prisma/client`.

---

## 14. Manutenção futura

- Para criar nova migration: `npx prisma migrate dev` no banco de dev e depois
  `DATABASE_URL=<url-do-teste> npx prisma migrate deploy` no `terabits_deploy_test`.
- Em CI, o banco `terabits_deploy_test` e a migration precisam existir antes de
  `npm run test:e2e`; se a senha for gerenciada por secret, fornecer
  `TEST_DATABASE_URL` ao job.
- Evitar `npm audit fix --force` (puxa mudança de major do Prisma e sai do guia).
