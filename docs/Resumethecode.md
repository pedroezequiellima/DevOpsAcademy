# Resumethecode — mapa do projeto DevOpsAcademy

> Guia de leitura para editar o código, completar a infraestrutura e executar os componentes com comunicação segura. Retrato de 28/12/2026. É um inventário estático: build, testes e deploy não foram executados nesta revisão.

## 1. Resumo executivo

O repositório é um monorepo com:

1. **Frontend:** Next.js e React em `frontend/`.
2. **API:** NestJS em `backend/`.
3. **Infraestrutura:** `docker-compose.yaml`, Dockerfiles, CI em `.github/` e Terraform em `infra/terraform/`.

A API implementa cadastro/login, autorização, CRUD de aplicações, variáveis criptografadas, auditoria, webhooks assinados, deploy/rollback e healthcheck, com PostgreSQL via Prisma. O frontend tem landing page, autenticação e painel ligados à API. **O deploy das aplicações continua simulado** e ainda não há ambiente de produção definido no repositório.

### Estado observado

| Área       | Estado atual | Próxima etapa necessária |
| ---------- | ------------ | ------------------------ |
| Backend    | API NestJS com Prisma/PostgreSQL; runtime de deploy simulado | Validar o fluxo em execução e implementar o runtime real |
| Frontend   | Telas implementadas e integradas à API; métricas de exemplo | Métricas reais, testes e revisão da sessão |
| Banco      | Schema, migration inicial e repositórios Prisma | Preparar banco de produção e backups |
| Containers | Dockerfiles do backend e frontend; Compose com banco, migration, API e web | Definir configuração de produção |
| CI/CD      | Workflow valida PRs e publica imagens no GHCR após push na `main` | Fazer o deploy em ambiente real |
| Terraform  | Estrutura base com provider Railway e variáveis; não cria recursos | Declarar recursos e validar com `terraform validate` |
| Segurança  | Proteções na API, Gitleaks e `npm audit` no CI | Resolver riscos antes de expor a clientes |

## 2. Stack, dependências e comandos

### Pré-requisitos

- Git.
- Node.js 24 (versão usada no CI e nos Dockerfiles) e npm.
- Docker Engine e Docker Compose.
- Terraform 1.6 ou mais novo, apenas para `infra/terraform/`.

### Backend

Dependências em [backend/package.json](../backend/package.json): NestJS 12 (`common`, `core`, `platform-express`, `config`, `swagger`, `authentication`), `@nestjs/throttler`, Prisma 6, Zod 4, Helmet, `reflect-metadata` e RxJS. Para desenvolvimento e testes: TypeScript, Vitest, Supertest, Oxlint e Prettier.

Na pasta `backend/`:

- Instalar pelo lockfile: `npm ci`.
- Criar a configuração local: copiar `.env.example` para `.env` e trocar os segredos.
- Desenvolvimento: `npm run start:dev`.
- Compilar e executar: `npm run build` e `npm run start:prod`.
- Verificar: `npm run lint`, `npm test`, `npm run test:e2e`.
- Prisma: `npx prisma generate`, `npx prisma migrate status`, `npx prisma migrate dev` (desenvolvimento) e `npx prisma migrate deploy` (aplica as existentes).
- `npm run format` **altera arquivos**; use de propósito.

Porta padrão: `3001` (variável `PORT`). Documentação em `/docs` e saúde em `/health`.

### Frontend

Dependências em [frontend/package.json](../frontend/package.json): Next.js 16, React 19, Tailwind CSS 4, `lucide-react` e `recharts`; TypeScript e ESLint para desenvolvimento.

Na pasta `frontend/`:

- Instalar: `npm ci`.
- Desenvolvimento: `npm run dev` (porta 3000).
- Build e produção: `npm run build` e `npm run start`.
- Lint: `npm run lint`.
- Não há script de testes.
- `NEXT_PUBLIC_API_URL` define o endereço da API e é fixada no build. É pública: **nunca coloque segredos nela**.

## 3. Como executar localmente

### Tudo com Docker

1. Copie `backend/.env.example` para `backend/.env`.
2. Gere valores distintos para `JWT_SECRET`, `ENCRYPTION_KEY` e `WEBHOOK_SECRET`.
3. Na raiz, rode:

```bash
docker compose --env-file backend/.env up --build
```

O Compose sobe o PostgreSQL, aplica as migrations, inicia a API e depois o frontend. O banco é publicado somente em `127.0.0.1:5432` e os dados ficam no volume `pgdata`.

- Frontend: `http://localhost:3000`
- API: `http://localhost:3001`

### Aplicações fora do Docker

```bash
docker compose --env-file backend/.env up -d postgres
cd backend
npm ci
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

Em outro terminal:

```bash
cd frontend
npm ci
npm run dev
```

Os testes e2e usam o banco separado `terabits_deploy_test`, que precisa existir e receber as migrations. Não use os valores de exemplo como credenciais reais.

## 4. Comunicação entre componentes

### Navegador → Frontend → API

As telas chamam a API por `frontend/src/services/platform.ts`, que usa o helper `services/api.ts`. Rotas privadas enviam `Authorization: Bearer <token>`. Em caso de `401`, o token é apagado e a pessoa volta ao login. A API libera a origem definida em `CORS_ORIGIN` (URL do frontend, sem barra final).

O token fica no `localStorage` e pode ser lido em caso de XSS. Um cookie `HttpOnly`, `Secure` e `SameSite` é a alternativa a avaliar antes de produção.

### API → PostgreSQL

`backend/src/database/repositories.ts` define os contratos, ligados aos repositórios Prisma em `database.module.ts`. As tabelas são `users`, `applications`, `env_vars`, `deployments` e `audit_logs`; os valores de `env_vars` são gravados cifrados. Em produção, use `prisma migrate deploy`, nunca `migrate dev`, e mantenha o banco em rede privada.

### API → runtime de containers (simulado)

`ContainerRuntime` é a fronteira para deploy e logs. Hoje usa `SimulatedContainerRuntime`, que não inicia containers. O runtime real deve usar a API do Docker ou Kubernetes (sem montar comandos de shell com dados de usuário), com permissões mínimas e limites de recursos. Ele recebe variáveis descriptografadas: nunca as registre em logs ou erros.

### Webhook GitHub → API

`POST /webhooks/github` não exige JWT, mas exige `X-Hub-Signature-256` calculada com `WEBHOOK_SECRET` sobre o corpo exato. O segredo é global e não há proteção contra replay.

## 5. Páginas do frontend

| URL          | Arquivo em `frontend/src/app/` | Estado atual |
| ------------ | ------------------------------ | ------------ |
| `/`          | `page.tsx`                     | Landing page |
| `/login`     | `(auth)/login/page.tsx`        | Login integrado |
| `/register`  | `(auth)/register/page.tsx`     | Cadastro integrado |
| `/dashboard` | `(panel)/dashboard/page.tsx`   | Lista, busca e situação das aplicações |
| `/new`       | `(panel)/new/page.tsx`         | Cadastro de aplicação |
| `/apps/[id]` | `(panel)/apps/[id]/page.tsx`   | Abas Deploys, Variáveis, Logs, Métricas e Configurações |
| `/audit`     | `(panel)/audit/page.tsx`       | Auditoria |
| `/users`     | `(panel)/users/page.tsx`       | Criação de contas por ADMIN |

`(panel)/layout.tsx` aplica `AuthGuard` e `Navbar`. A proteção no navegador é só de interface: a autorização real é feita pela API.

## 6. Inventário dos arquivos

### Raiz, GitHub, docs e infra

- `README.md`: apresentação, equipe e execução.
- `guia_de_arquitetura_e_contribui_o.md`: proposta inicial de arquitetura; confira com o código.
- `docker-compose.yaml`: PostgreSQL, migration, backend e frontend.
- `.gitignore`: ignora dependências, builds e arquivos `.env`.
- `.gitleaks.toml`: regras de busca de segredos e exceções para dados fictícios.
- `.github/workflows/ci.yaml`: padrão de branch, segurança, backend, frontend, Compose e publicação no GHCR.
- `.github/dependabot.yml`: atualização de dependências npm e actions.
- `.github/rulesets/main.json`: regra de proteção da `main` (precisa ser importada no GitHub).
- `.github/pull_request_template.md`: modelo e checklist de PR.
- `docs/Resumethecode.md`: este mapa.
- `docs/PROXIMOS-PASSOS.md`: próximas etapas.
- `docs/BRANCHES-E-CI.md`: branches, PRs e pipeline.
- `infra/terraform/main.tf`: versão mínima e provider Railway.
- `infra/terraform/variables.tf`: token, ambiente e imagens.
- `infra/terraform/terraform.tfvars.example`: exemplo sem token real.
- `infra/terraform/.gitignore`: ignora state e `.tfvars`.
- `infra/terraform/README.md`: instruções de uso.

### Backend: configuração e documentação

- `package.json` e `package-lock.json`: scripts e dependências.
- `Dockerfile` e `.dockerignore`: imagem em dois estágios, com usuário não root.
- `nest-cli.json`, `tsconfig.json`, `tsconfig.build.json`: compilação.
- `vitest.config.ts`, `vitest.config.e2e.ts`, `vitest.env.ts`: testes.
- `.env.example`: variáveis necessárias, incluindo as do PostgreSQL.
- `.gitignore`, `.gitattributes`, `.oxlintrc.json`, `.prettierrc`: padrões do projeto.
- `README.md`: rotas, arquitetura e execução.
- `docs/SEGURANCA.md`: proteções, checklist e riscos.
- `docs/INTEGRACAO-BANCO.md` e `INTEGRACAO-BANCO-EXECUCAO.md`: plano e registro da integração.
- `docs/INTEGRACAO-INFRA.md`: contrato do runtime e do webhook.

### Backend: código (`backend/src/`)

- `main.ts`: ponto de entrada e Swagger.
- `setup-app.ts`: Helmet, proxy, validação, CORS e encerramento.
- `app.module.ts`: configuração, JWT, rate limit e módulos.
- `config/env.ts`: validação das variáveis de ambiente.
- `health/health.controller.ts`: saúde da API.
- `database/entities.ts`, `repositories.ts`, `errors.ts`, `database.module.ts`: tipos, contratos e vínculos.
- `database/prisma/`: cliente Prisma, tratamento de erros e repositórios de usuários, aplicações, variáveis, deploys e auditoria.
- `database/in-memory/`: implementação em memória, não usada pelo módulo atual.
- `auth/`: controller, serviço, schemas, módulo, tipos, provedor JWT e testes.
- `applications/`: controller, serviço, schemas e módulo do CRUD.
- `common/id-param.ts`: validação de UUID.
- `env-vars/`: controller, serviço, módulo e `secret-box.ts` (AES-256-GCM), com testes.
- `deployments/`: controller, serviço, schemas e módulo.
- `deployments/runtime/`: contrato `ContainerRuntime` e versão simulada.
- `webhooks/`: controller, serviço, schemas, módulo e assinatura HMAC, com testes.
- `audit/`: controller, serviço e módulo.

### Backend: banco e testes

- `backend/prisma/schema.prisma`: enums e os cinco modelos.
- `backend/prisma/migrations/`: migration inicial e `migration_lock.toml`.
- `backend/test/platform.e2e-spec.ts`: fluxo completo da API.

### Frontend: configuração

- `package.json` e `package-lock.json`: scripts e dependências.
- `Dockerfile` e `.dockerignore`: imagem da aplicação.
- `next.config.ts`: Cache Components, pré-carregamento parcial e Tailwind via Turbopack.
- `tsconfig.json`, `eslint.config.mjs`, `.gitignore`: padrões do projeto.
- `AGENTS.md`: instruções para agentes de código.
- `README.md`: ainda é o do template.
- `public/`: imagens padrão do template.

### Frontend: código (`frontend/src/`)

- `app/layout.tsx` e `globals.css`: layout em `pt-BR`, título Terabits e estilos.
- `app/`: telas listadas na seção 5.
- `components/app/AppForm.tsx`: formulário de criação e edição.
- `components/app/DeploysTab.tsx`: publicar imagem, histórico e rollback.
- `components/app/EnvVarsTab.tsx`: criar, alterar e apagar variáveis.
- `components/app/LogsTab.tsx`: logs vindos da API.
- `components/app/MetricsTab.tsx`: gráficos com dados de exemplo.
- `components/app/SettingsTab.tsx`: editar e remover a aplicação.
- `components/panel/`: `AuthGuard` e `Navbar`.
- `components/ui/`: `Button`, `Field`, `Feedback` e `Logo`.
- `hooks/useResource.ts`: carregamento, erro e recarga de dados.
- `services/`: `api.ts`, `platform.ts` e `format.ts`.
- `types/index.ts`: tipos com os mesmos campos da API.
- `mocks/metrics.mock.ts`: usado na aba Métricas.
- `mocks/apps`, `deployments`, `envVars` e `logs`: não são importados hoje.

## 7. Falhas e pontos de atenção

### Funcionalidade

- Deploy, logs e rollback não controlam infraestrutura real.
- Métricas são dados de exemplo.
- Não há testes do frontend.
- O dashboard busca os deploys de cada aplicação separadamente, o que pode pesar com muitas aplicações.

### Contratos e configuração

- Sem `engines` nos `package.json` para fixar a versão do Node.
- O Terraform aponta para a Railway, mas o plano anterior previa VPS com Traefik.
- As variáveis de imagem do Terraform ainda não são usadas por nenhum recurso.
- O frontend publicado usa `http://localhost:3001` se a variável `NEXT_PUBLIC_API_URL` do GitHub não estiver definida.

### Segurança e produção

- Token em `localStorage`.
- Segredo de webhook global, sem proteção contra replay.
- Posse do repositório não é verificada e os domínios não são limitados.
- Restringir `ALLOWED_IMAGE_PREFIXES` à organização.
- O rate limit é em memória, inadequado para várias réplicas.
- No job de publicação, as actions do Docker usam tag em vez de SHA.
- Desativar o Swagger, usar HTTPS e configurar `TRUST_PROXY` somente para proxies confiáveis.

## 8. Roteiro recomendado para infraestrutura

1. **Ambientes:** definir URLs, portas e `CORS_ORIGIN` de produção.
2. **Destino:** decidir entre Railway e VPS com Docker/K3s e Traefik.
3. **Terraform:** declarar os recursos e revisar o `terraform plan` antes de qualquer `apply`.
4. **Banco:** PostgreSQL privado, segredos, backups e teste de restauração.
5. **Imagens:** publicar e implantar com a tag do SHA do commit.
6. **CI:** importar o ruleset da `main` e confirmar que o check `CI OK` passa.
7. **CD das aplicações:** workflow separado com build, testes, imagem e webhook assinado.
8. **Runtime real:** isolamento por aplicação, limites de CPU e memória e logs sem segredos.
9. **Produção:** TLS, firewall, rotação de segredos, monitoramento e rollback.

## 9. Documentos de referência

- [README da raiz](../README.md)
- [Próximos passos](PROXIMOS-PASSOS.md)
- [Branches e CI](BRANCHES-E-CI.md)
- [README do backend](../backend/README.md)
- [Segurança](../backend/docs/SEGURANCA.md)
- [Integração com o banco](../backend/docs/INTEGRACAO-BANCO.md)
- [Integração com a infra](../backend/docs/INTEGRACAO-INFRA.md)
- [Terraform](../infra/terraform/README.md)
- [Guia de arquitetura](../guia_de_arquitetura_e_contribui_o.md)