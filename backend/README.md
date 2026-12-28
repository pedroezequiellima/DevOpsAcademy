# Backend — Plataforma de Deploy Terabits

API da plataforma de deploy da Terabits (Projeto Integrador). Ela é o "gerente" do sistema: cuida do login, cadastra as aplicações, guarda as variáveis de ambiente criptografadas, recebe o aviso do GitHub Actions e manda fazer o deploy ou o rollback.

> **Status atual:** a API está completa e testada, com dados persistidos no **PostgreSQL via Prisma**, mas o deploy ainda é **simulado**.
> - Integração com o banco concluída: [guia](docs/INTEGRACAO-BANCO.md) e [registro da execução](docs/INTEGRACAO-BANCO-EXECUCAO.md)
> - A ligação com Docker/K3s e com o GitHub Actions é feita pela Infra: [docs/INTEGRACAO-INFRA.md](docs/INTEGRACAO-INFRA.md)
> - Visão geral e passos seguintes do projeto: [../PROXIMOS-PASSOS.md](../PROXIMOS-PASSOS.md)
>
> **Segurança:** o que está protegido, a varredura feita e o checklist de produção estão em [docs/SEGURANCA.md](docs/SEGURANCA.md).

**Stack:** Node.js 24 · NestJS 12 · TypeScript · Zod (validação) · `@nestjs/authentication` (JWT) · Swagger · Vitest

---

## Como rodar

Pré-requisitos: **Node.js 20 ou mais novo** (`node -v`).

```bash
cd backend
npm install

# 1. Crie o arquivo de configuração
cp .env.example .env
#    Abra o .env e troque JWT_SECRET, ENCRYPTION_KEY e WEBHOOK_SECRET por valores aleatórios:
#    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
#    Os valores de POSTGRES_* devem bater com o DATABASE_URL (padrão: terabits:terabits@localhost:5432/terabits_deploy)

# 2. Suba o PostgreSQL local (porta 5432, volume persistente) e aplique as migrations
docker compose --env-file .env -f ../docker-compose.yaml up -d postgres
npx prisma migrate deploy

# 3. Suba em modo desenvolvimento (reinicia sozinho ao salvar)
npm run start:dev
```

- API: http://localhost:3001
- **Swagger (documentação interativa de todas as rotas):** http://localhost:3001/docs
- Health check: http://localhost:3001/health

Se faltar alguma variável no `.env`, a API não sobe e o terminal mostra qual variável está errada.
O `.env` é gitignored: **nunca** o commite.

### Comandos

| Comando | O que faz |
|---|---|
| `npm run start:dev` | Sobe a API em modo desenvolvimento |
| `npm run build` e depois `npm run start:prod` | Compila e roda a versão de produção (`dist/main.js`) |
| `docker compose --env-file .env -f ../docker-compose.yaml up -d postgres` | Sobe o PostgreSQL local do `docker-compose.yaml` da raiz |
| `npx prisma migrate dev` | Cria e aplica uma nova migration ao alterar `prisma/schema.prisma` (gera o client) |
| `npx prisma migrate deploy` | Aplica migrations já existentes (dev, testes e CI; não cria arquivo novo) |
| `npx prisma migrate status` | Mostra se o banco está atualizado |
| `npm test` | Testes unitários (criptografia, assinatura do webhook) |
| `npm run test:e2e` | Teste de ponta a ponta: cadastro → app → variáveis → deploy → rollback → auditoria (usa o banco isolado `terabits_deploy_test`, definido em `vitest.env.ts`) |
| `npm run lint` | Verificação de qualidade do código |
| `npm run format` | Formata o código (Prettier) |

### Testando na mão pelo Swagger

1. Abra http://localhost:3001/docs
2. `POST /auth/register` para criar seu usuário (**o primeiro cadastrado vira ADMIN**)
3. `POST /auth/login` e copie o `accessToken`
4. Clique em **Authorize** (cadeado no topo) e cole o token
5. Agora todas as rotas funcionam: crie uma aplicação, defina variáveis, faça um deploy manual etc.

> Os dados ficam persistidos no PostgreSQL (`terabits_deploy`), então continuam lá após reiniciar a API. Os testes e2e usam o banco separado `terabits_deploy_test` e limpam as tabelas antes de cada caso, sem tocar no banco de desenvolvimento.

---

## Rotas da API

Todas as rotas exigem o header `Authorization: Bearer <token>`, menos as marcadas como **públicas**.
Detalhes de cada campo estão no Swagger.

| Método | Rota | O que faz |
|---|---|---|
| GET | `/health` | **Pública.** A API está no ar? |
| POST | `/auth/register` | Cadastro `{ name, email, password }`. Aberto em desenvolvimento; em produção, só um ADMIN logado cadastra (ver [segurança](docs/SEGURANCA.md)) |
| POST | `/auth/login` | **Pública.** Login `{ email, password }` → `{ accessToken, expiresIn, user }` |
| GET | `/auth/me` | Dados do usuário logado |
| POST | `/applications` | Cadastra uma app `{ name, repoUrl, branch?, port, domain? }` |
| GET | `/applications` | Lista as apps (DEV vê as dele, ADMIN vê todas) |
| GET | `/applications/:id` | Detalhes de uma app |
| PATCH | `/applications/:id` | Altera campos da app |
| DELETE | `/applications/:id` | Remove a app, junto com as variáveis e o histórico |
| GET | `/applications/:id/env-vars` | Lista as variáveis (valor sempre `********`) |
| PUT | `/applications/:id/env-vars/:KEY` | Cria ou atualiza uma variável `{ value }` |
| DELETE | `/applications/:id/env-vars/:KEY` | Remove uma variável |
| GET | `/applications/:id/deployments` | Histórico de deploys (mais novo primeiro) |
| POST | `/applications/:id/deployments` | Deploy manual `{ imageTag }` |
| POST | `/applications/:id/rollback` | Volta para a versão estável anterior `{ deploymentId? }` |
| GET | `/applications/:id/logs?lines=100` | Últimas linhas de log do container |
| GET | `/audit-logs` | Quem fez o quê (ADMIN vê tudo, DEV vê só as próprias ações) |
| POST | `/webhooks/github` | **Pública, mas exige assinatura.** Chamada pelo GitHub Actions #2 |

**Códigos de resposta:** `400` dado inválido · `401` sem login ou token inválido · `403` sem permissão (ex.: cadastro fechado) · `404` não existe **ou não é sua** · `409` conflito (nome/e-mail/domínio já usado, rollback impossível) · `429` tentativas demais (espere 1 minuto).

### Para o pessoal do frontend

- A URL da API vem de uma variável (ex.: `NEXT_PUBLIC_API_URL=http://localhost:3001`).
- Depois do login, guarde o `accessToken` e mande em toda chamada: `Authorization: Bearer <token>`.
- Resposta `401` significa que o token expirou: mande pra tela de login.
- O endereço do painel precisa estar no `CORS_ORIGIN` do `.env` do backend (padrão `http://localhost:3000`, a porta padrão do Next).
- O formato exato de cada rota está no Swagger (`/docs`).

**Exemplos de dados**
- `name` da app: `minha-api` (minúsculas, números e hífen, de 3 a 50 caracteres; vira o nome do container)
- `repoUrl`: `https://github.com/terabits/minha-api` (salvo em minúsculas e sem `.git`)
- `imageTag`: `ghcr.io/terabits/minha-api:3f2a1bc` (imagem com tag, normalmente o SHA do commit)
- Chave de variável: `DATABASE_URL` (letras maiúsculas, números e `_`)

---

## Como o código está organizado

```
src/
├── main.ts                 # sobe o servidor + Swagger
├── setup-app.ts            # validação, CORS (usado também nos testes)
├── app.module.ts           # junta todos os módulos + login global
├── config/env.ts           # variáveis do .env validadas
├── database/               # ⭐ CAMADA DE DADOS (fronteira com o banco)
│   ├── entities.ts         #   formato das 5 tabelas
│   ├── repositories.ts     #   contratos: o que dá pra salvar/buscar
│   ├── errors.ts           #   UniqueConstraintError
│   ├── prisma/             #   implementação em PostgreSQL (Prisma 6)
│   │   ├── prisma.service.ts  #   PrismaClient + ciclo de vida da conexão
│   │   ├── errors.ts          #   P2002 → erro de domínio; P2025 → null/false
│   │   └── *.repository.ts    #   os 5 repositórios + helper de erros
│   ├── in-memory/          #   implementação antiga em memória (referência)
│   └── database.module.ts  #   ÚNICO lugar que escolhe memória ou Prisma
├── auth/                   # cadastro, login, JWT
├── applications/           # CRUD de aplicações + regra de quem pode ver o quê
├── env-vars/               # variáveis de ambiente + criptografia (secret-box.ts)
├── deployments/            # deploy, rollback, histórico, logs
│   └── runtime/            #   ⭐ fronteira com a Infra (Docker/K3s)
├── webhooks/               # rota do GitHub Actions + verificação da assinatura
├── audit/                  # registro de auditoria
└── health/                 # /health
test/platform.e2e-spec.ts   # teste do fluxo completo

prisma/
├── schema.prisma           # 5 tabelas + enums (mapeados para snake_case)
└── migrations/             # SQL versionado aplicado com migrate dev/deploy
docker-compose.yml          # PostgreSQL 17 local (credenciais via .env)
```

Cada módulo segue o padrão do NestJS:
- **controller:** só HTTP, recebe a requisição e valida com Zod
- **service:** as regras de negócio
- **repository:** acesso aos dados

### As duas "fronteiras"

O backend foi feito pra não depender do banco nem da VPS estarem prontos:

```
              ┌────────────── Backend ──────────────┐
Frontend ───▶ │ controllers → services              │
              │      │                  │           │
              │      ▼                  ▼           │
              │  Repositories       ContainerRuntime│
              └──────┼──────────────────┼───────────┘
                     ▼                  ▼
       hoje: Prisma + PostgreSQL   hoje: simulado
       (ligado ✅)                 depois: Docker / K3s
                                   na VPS (Infra)
```

Pra trocar a implementação, basta mudar uma linha:
- banco: `src/database/database.module.ts`
- infra: `src/deployments/deployments.module.ts`

Nenhuma regra de negócio muda.

---

## Regras de negócio implementadas (guia, seção 3)

| Regra | Como foi feita |
|---|---|
| Acesso por login | Guarda global do `@nestjs/authentication`: toda rota exige token, só as marcadas com `@Public()` são abertas. |
| Isolamento por usuário | `ApplicationsService.getAccessible()`: DEV só acessa as apps dele, ADMIN acessa todas. App de outra pessoa responde **404** (pra não revelar que ela existe). |
| Sem acesso direto à VPS | Deploy, rollback e logs são feitos só por rotas da API. |
| Segredos protegidos | Valores criptografados com AES-256-GCM antes de salvar (`env-vars/secret-box.ts`). A API nunca devolve o valor, e logs e auditoria mostram só o nome da variável. |
| Histórico e rollback | Todo deploy vira uma linha em `deployments`. O rollback cria um **novo** deploy com a imagem anterior, então o histórico nunca é apagado. |
| Bloqueio por falha nos testes | Fica no GitHub Actions #2: se o build ou os testes falharem, ele não chama o webhook. Se o container não subir, o deploy fica `FAILED`. |
| Auditoria | Criar, alterar ou remover app, mexer em variável, deploy e rollback ficam registrados em `audit_logs`. |

---

## Decisões que tomamos (e por quê)

- **Camada de dados separada por contratos** (`repositories.ts`), pra que backend e banco possam ser feitos em paralelo por pessoas diferentes.
- **Os ids são UUID**, iguais em memória e no Postgres.
- **O primeiro usuário cadastrado vira ADMIN** e os outros entram como DEV. Assim não precisa de script pra criar o admin. Em produção, só o `ADMIN_EMAIL` pode ser esse primeiro, e o cadastro fica fechado (só ADMIN cria contas).
- **Sem refresh token:** o token dura `JWT_TTL` (padrão 1h) e depois o usuário faz login de novo. É mais simples e não precisa guardar tokens no banco.
- **A senha nunca sai do repositório.** Só `findCredentials()` devolve o hash, e só o login usa. O login demora o mesmo tempo com e-mail existente ou não, pra não denunciar quais e-mails estão cadastrados.
- **O webhook é assinado com HMAC-SHA256**, no mesmo formato do GitHub (`X-Hub-Signature-256`), e a assinatura é conferida antes de ler o corpo.
- **Tiramos o NestJS Observe**, que vem por padrão no `nest new`. É um serviço pago e externo; o projeto pede open source e vai usar Prometheus + Grafana.
- **O deploy roda dentro da própria requisição** (síncrono), por simplicidade. Se o deploy real ficar demorado, o próximo passo é usar uma fila (`@nestjs/bullmq`) e o frontend acompanhar o status.

## Próximos passos

- [x] **Banco:** implementar os repositórios com Prisma ([guia](docs/INTEGRACAO-BANCO.md), [execução](docs/INTEGRACAO-BANCO-EXECUCAO.md))
- [ ] **Infra:** implementar o `ContainerRuntime` real e configurar o GitHub Actions #2 ([guia](docs/INTEGRACAO-INFRA.md), [próximos passos](../PROXIMOS-PASSOS.md))
- [ ] Rota pra ADMIN mudar o cargo de usuários
- [ ] Logs em tempo real (Server-Sent Events) pra aba Logs do painel
- [ ] Riscos ainda abertos (segredo de webhook por app, posse do repositório, domínios): ver [docs/SEGURANCA.md](docs/SEGURANCA.md#5-riscos-conhecidos-e-próximos-passos)
- [ ] Métricas para o Prometheus
