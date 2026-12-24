# Resumethecode — mapa do projeto DevOpsAcademy

> Guia de leitura para editar o código, completar a infraestrutura e executar os componentes com comunicação segura. Este documento descreve o estado encontrado no repositório em 22/12/2026; é um inventário estático, não uma confirmação de que build, testes ou deploy foram executados nesta revisão.

## 1. Resumo executivo

O repositório é um monorepo com três partes planejadas:

1. **Frontend:** Next.js e React em `frontend/`.
2. **API:** NestJS em `backend/`.
3. **Infraestrutura:** PostgreSQL local já tem Compose no backend; Dockerfiles das aplicações, CI/CD e runtime de containers ainda precisam ser completados principalmente em `infra/`, `.github/workflows/` e nos projetos.

A API já implementa cadastro/login, autorização, CRUD de aplicações, variáveis criptografadas, auditoria, webhooks assinados, deploy/rollback e healthcheck. Os cinco repositórios agora estão ligados ao PostgreSQL via Prisma e há uma migration inicial e um Compose local para o banco. **O deploy continua simulado**, e a infraestrutura de aplicação/produção ainda não existe como arquivos executáveis. O frontend ainda é um esqueleto: a home é do template Next.js e a maioria das páginas do produto está vazia.

### Estado observado

| Área       | Estado atual                                                                                    | Próxima etapa necessária                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Backend    | API NestJS ligada aos repositórios Prisma/PostgreSQL; runtime de deploy simulado                | Validar banco/migrações em execução e substituir runtime simulado por implementação segura         |
| Frontend   | Rotas planejadas, páginas majoritariamente vazias; helper HTTP sem consumidores                 | Implementar telas, autenticação/sessão, proteção de rotas e integração com API                     |
| Banco      | Prisma, schema, migration inicial e repositórios adicionados; PostgreSQL local via Compose      | Validar migration e testes com banco; preparar banco gerenciado/produção e backups                 |
| Containers | Compose em `backend/docker-compose.yml` sobe apenas PostgreSQL; sem Dockerfiles da API/frontend | Criar e validar Dockerfiles e Compose de aplicação; manter segredos fora das imagens               |
| CI/CD      | `.github/workflows/` sem arquivos; nenhum workflow ativo                                        | Criar CI para validação e, separadamente, workflow de deploy de aplicações                         |
| Segurança  | Boas proteções já implementadas na API, mas riscos conhecidos e frontend ainda sem auth         | Resolver riscos antes de exposição a clientes; HTTPS, secrets, rede privada e controles de runtime |

## 2. Stack, dependências e comandos

### Pré-requisitos

- Node.js e npm compatíveis com as dependências instaladas nos lockfiles. O README do backend diz Node 20+, mas o lockfile inclui dependências que podem exigir versões mais novas; valide a versão com `npm ci` e mantenha uma versão de Node explícita e compatível no projeto/CI. A documentação também cita Node 24.
- Git.
- Docker Engine e Docker Compose apenas quando os arquivos de infraestrutura forem criados. Neste momento não há configuração Compose executável no repositório.

### Backend

Dependências declaradas em [backend/package.json](backend/package.json): NestJS 12 (`@nestjs/common`, `core`, `platform-express`, `config`, `swagger`, `throttler` e `authentication`), Prisma Client/CLI 6, Zod 4, Helmet, `reflect-metadata` e RxJS. Desenvolvimento/testes usam Nest CLI/testing/schematics, TypeScript, Vitest/Vite, Supertest, Oxlint e Prettier. [backend/package-lock.json](backend/package-lock.json) fixa as versões resolvidas e contém overrides de dependências.

Na pasta `backend/`:

- Instalar exatamente pelo lockfile: `npm ci` (ou `npm install` durante alterações de dependências).
- Criar configuração local a partir de [backend/.env.example](backend/.env.example): `cp .env.example .env`; substituir todos os segredos placeholder por valores aleatórios distintos.
- Executar API em desenvolvimento: `npm run start:dev`.
- Compilar: `npm run build`; executar compilado: `npm run start:prod`.
- Verificar: `npm test`, `npm run test:e2e`, `npm run lint`.
- Comandos Prisma: `npx prisma migrate status`, `npx prisma migrate dev` (desenvolvimento) e `npx prisma migrate deploy` (aplica migrations existentes).
- `npm run format` formata e **altera arquivos**; use apenas deliberadamente.

Porta padrão do backend: `3000` (configurável por `PORT`). Endpoints de documentação e saúde: `/docs` e `/health`, quando habilitados.

### Frontend

Dependências declaradas em [frontend/package.json](frontend/package.json): Next.js 16, React/React DOM 19, Tailwind CSS 4, `lucide-react` e `recharts`; ferramentas de desenvolvimento incluem TypeScript, ESLint e configuração Next. Os dois últimos pacotes de UI não aparecem usados nos arquivos atuais de `src`. [frontend/package-lock.json](frontend/package-lock.json) registra versões resolvidas.

Na pasta `frontend/`:

- Instalar: `npm ci`.
- Iniciar desenvolvimento: `npm run dev` (Next usa a porta 3000 por padrão; configure outra porta para evitar conflito com a API).
- Build e produção: `npm run build`, depois `npm run start`.
- Lint: `npm run lint`.
- Não existe script de testes frontend declarado.
- Configure `NEXT_PUBLIC_API_URL` no ambiente do frontend. É uma variável pública do bundle: **nunca coloque segredos nela**.

## 3. Como executar localmente hoje

O backend agora usa PostgreSQL via Prisma; é necessário iniciar o banco e aplicar a migration antes de subir a API. Em dois terminais, dentro de cada projeto:

1. Em `backend/`, copie `.env.example` para `.env`, gere `JWT_SECRET`, `ENCRYPTION_KEY` e `WEBHOOK_SECRET` distintos. Acrescente também `POSTGRES_USER`, `POSTGRES_PASSWORD` e `POSTGRES_DB` ao `.env`, usando valores que correspondam ao `DATABASE_URL` (padrões documentados: `terabits`, `terabits` e `terabits_deploy`). **Essas três variáveis são exigidas pelo Compose, mas ainda não estão declaradas no `.env.example`.**
2. Ainda em `backend/`, instale dependências com `npm ci`; suba somente o PostgreSQL com `docker compose up -d`; aplique as migrations existentes com `npx prisma migrate deploy`; então inicie a API com `npm run start:dev`. O Compose publica o banco somente em `127.0.0.1:5432` e mantém os dados no volume `pgdata`.
3. Em `frontend/`, instale com `npm ci`, configure `NEXT_PUBLIC_API_URL=http://localhost:3000` e rode o frontend em outra porta, por exemplo `npm run dev -- --port 3001`.
4. No `.env` do backend, configure `CORS_ORIGIN=http://localhost:3001` para permitir a origem local do frontend. Se usar outras portas/domínios, alinhe os dois valores.
5. Acesse `http://localhost:3000/health` e `http://localhost:3000/docs`. O acesso de frontend ainda não representa um fluxo completo porque as páginas de autenticação e painel não estão implementadas.

Os dados da API ficam persistidos no PostgreSQL; o runtime de deploy continua simulado. Os testes e2e usam um banco separado (`terabits_deploy_test`), portanto ele também precisa existir e receber as migrations antes de `npm run test:e2e`. Não use os valores de exemplo como credenciais reais.

### Cuidado com portas e instruções conflitantes

- O backend usa `PORT=3000` no exemplo, enquanto o guia antigo propõe backend em `3001` e frontend em `3000`; também é a porta padrão do Next. Escolha um único arranjo e alinhe `PORT`, `CORS_ORIGIN` e `NEXT_PUBLIC_API_URL`.
- O helper do frontend tem fallback `http://localhost:3001`, mas a API documenta `localhost:3000`. Defina explicitamente `NEXT_PUBLIC_API_URL` ao desenvolver.
- O Compose executável atual está em [backend/docker-compose.yml](backend/docker-compose.yml) e sobe somente o PostgreSQL; os exemplos de frontend/backend em Compose no guia da raiz continuam sendo propostas, não arquivos implementados.
- `backend/docker-compose.yml` exige `POSTGRES_USER`, `POSTGRES_PASSWORD` e `POSTGRES_DB` no `.env`, mas [backend/.env.example](backend/.env.example) ainda não lista essas variáveis. Inclua-as localmente e mantenha-as alinhadas com `DATABASE_URL`; não coloque credenciais reais no guia ou no Compose.
- A orientação `Node 20 ou mais novo` do README não é garantia suficiente diante das versões transitivas no lockfile. Fixe e teste uma versão suportada em local e CI.

## 4. Comunicação entre componentes

### Navegador → Frontend → API

O navegador carrega o Next.js. As páginas devem chamar a API através de `frontend/src/services/api.ts`, usando `NEXT_PUBLIC_API_URL`. As rotas privadas da API exigem `Authorization: Bearer <accessToken>`. O backend valida CORS usando `CORS_ORIGIN`; a origem deve ser a URL do frontend, sem barra final, e não a URL da API.

Atualmente o helper HTTP não é chamado por outras partes do frontend. Ainda é necessário implementar login/cadastro, persistência de sessão, tratamento de `401`, logout e autorização de navegação. O helper guarda/leva token a partir de `localStorage`, o que tem risco em caso de XSS; preferir sessão com cookie `HttpOnly`, `Secure`, `SameSite` via desenho adequado de backend/BFF ou documentar e aceitar conscientemente o trade-off antes de lançar.

### API → PostgreSQL (integração Prisma adicionada)

A fronteira de persistência é `backend/src/database/repositories.ts`; `backend/src/database/database.module.ts` agora vincula os cinco contratos aos repositórios Prisma. `PrismaService` abre e fecha a conexão junto com o ciclo de vida Nest. O schema e a migration inicial definem as tabelas `users`, `applications`, `env_vars`, `deployments` e `audit_logs`; os dados secretos de `env_vars` são armazenados como ciphertext. A migration deve ser aplicada antes de iniciar a API. A integração está implementada no código, mas não foi validada por execução nesta atualização.

Para desenvolvimento, o Compose fica dentro de `backend/`: execute `docker compose up -d` a partir dessa pasta. Configure `DATABASE_URL` para `localhost:5432` quando a API roda fora do container. Para aplicar migrations existentes use `npx prisma migrate deploy`; ao editar o schema em desenvolvimento, crie nova migration com `npx prisma migrate dev --name nome_da_migration`. Em produção, usar procedimento controlado de release (`prisma migrate deploy`), nunca `migrate dev`.

O contrato está em [backend/docs/INTEGRACAO-BANCO.md](backend/docs/INTEGRACAO-BANCO.md); o schema executável está em [backend/prisma/schema.prisma](backend/prisma/schema.prisma). Para testes e2e, [backend/vitest.env.ts](backend/vitest.env.ts) aponta para o banco separado `terabits_deploy_test`. O Compose atual é apenas para desenvolvimento local; em produção o banco deve ficar em rede privada e não ser publicado na interface pública.

### API → runtime de containers (ainda simulado)

`ContainerRuntime` é a fronteira para deploy e logs. O binding atual escolhe `SimulatedContainerRuntime`, que não inicia containers. A substituição deve usar a API Docker/Kubernetes (não concatenar comandos de shell com dados de usuário), credenciais mínimas e isoladas, limites de recursos, rede restrita e proteção contra acesso privilegiado ao host. O runtime recebe variáveis já descriptografadas: nunca as inclua em logs, mensagens de erro, labels ou metadados expostos. O contrato e o fluxo de webhook estão em [backend/docs/INTEGRACAO-INFRA.md](backend/docs/INTEGRACAO-INFRA.md).

### Webhook GitHub → API

`POST /webhooks/github` é público somente no sentido de não exigir JWT; precisa de `X-Hub-Signature-256` válida calculada com `WEBHOOK_SECRET` sobre os bytes exatos do corpo. A API confere HMAC e valida payload antes de iniciar os deploys encontrados por repositório/branch. Use HTTPS, segredos em GitHub Secrets/secret manager e rotação planejada. O uso de um segredo global, falta de proteção anti-replay/idempotência e falta de associação criptográfica entre a origem e a aplicação são riscos conhecidos; não exponha o endpoint para uso multi-tenant sem resolvê-los.

## 5. Páginas e estrutura do frontend

Os grupos entre parênteses são route groups do App Router e não aparecem na URL.

| URL          | Arquivo                                                                                      | Estado atual                                                |
| ------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `/`          | [frontend/src/app/page.tsx](frontend/src/app/page.tsx)                                       | Página padrão do create-next-app, não é uma home do produto |
| `/login`     | [frontend/src/app/(auth)/login/page.tsx](<frontend/src/app/(auth)/login/page.tsx>)           | Vazio; formulário e integração de login pendentes           |
| `/register`  | [frontend/src/app/(auth)/register/page.tsx](<frontend/src/app/(auth)/register/page.tsx>)     | Vazio; formulário e integração de cadastro pendentes        |
| `/dashboard` | [frontend/src/app/(panel)/dashboard/page.tsx](<frontend/src/app/(panel)/dashboard/page.tsx>) | Vazio; painel pendente                                      |
| `/new`       | [frontend/src/app/(panel)/new/page.tsx](<frontend/src/app/(panel)/new/page.tsx>)             | Vazio; criação de aplicação pendente                        |
| `/audit`     | [frontend/src/app/(panel)/audit/page.tsx](<frontend/src/app/(panel)/audit/page.tsx>)         | Vazio; auditoria pendente                                   |

Também há `frontend/src/app/(panel)/layout.tsx` vazio: não implementa navegação compartilhada ou proteção. Não há telas de detalhes no estado atual apesar de serem mencionadas no guia.

## 6. Inventário dos arquivos existentes

### Raiz e GitHub

- [README.md](README.md): vazio; não há introdução rápida na raiz.
- [guia_de_arquitetura_e_contribui_o.md](guia_de_arquitetura_e_contribui_o.md): visão pretendida do monorepo, exemplos de Dockerfiles/Compose, instruções para Prisma, execução local, comunicação, divisão de trabalho e fluxo Git. Parte dos arquivos descritos ainda não existe; valide com o código atual antes de seguir literalmente.
- [.gitignore](.gitignore): vazio. As pastas backend e frontend têm ignores próprios, mas faltam regras de raiz para artefatos e segredos colocados fora delas.
- `.github/workflows/`: diretório vazio; não há workflow de CI/CD configurado no estado atual.
- [.github/pull_request_template.md](.github/pull_request_template.md): vazio; sem checklist de PR.
- `docs/`: diretório raiz vazio.
- `infra/`: diretório vazio; ainda não há manifests de infraestrutura.

### Backend: configuração e documentação

- [backend/package.json](backend/package.json): scripts e dependências da API; detalhes na seção de dependências.
- [backend/package-lock.json](backend/package-lock.json): lockfile npm reproduzível.
- [backend/docker-compose.yml](backend/docker-compose.yml): serviço PostgreSQL 17 Alpine para desenvolvimento local, variáveis obrigatórias vindas de `.env`, bind limitado a loopback, volume persistente e healthcheck. Não inicia backend nem frontend.
- [backend/nest-cli.json](backend/nest-cli.json): opções do CLI Nest e limpeza da saída de build.
- [backend/tsconfig.json](backend/tsconfig.json): compilação TypeScript estrita/NodeNext e suporte a decorators.
- [backend/tsconfig.build.json](backend/tsconfig.build.json): configura arquivos incluídos no build do backend.
- [backend/vitest.config.ts](backend/vitest.config.ts): configuração dos testes unitários.
- [backend/vitest.config.e2e.ts](backend/vitest.config.e2e.ts): configuração dos testes end-to-end.
- [backend/vitest.env.ts](backend/vitest.env.ts): valores de ambiente fictícios usados por testes.
- [backend/.env.example](backend/.env.example): nomes e placeholders de configuração; inclui modo, porta, JWT, criptografia, webhook, CORS, banco, ADMIN, Swagger, prefixo de imagem e proxy.
- [backend/.gitignore](backend/.gitignore): ignora dependências, build, logs e `.env`, mantendo o exemplo de ambiente.
- [backend/.gitattributes](backend/.gitattributes): normaliza finais de linha LF.
- [backend/.oxlintrc.json](backend/.oxlintrc.json): regras do Oxlint.
- [backend/.prettierrc](backend/.prettierrc): opções de formatação Prettier.
- [backend/README.md](backend/README.md): instruções, rotas, decisões arquiteturais, regras e execução; informa PostgreSQL via Prisma e runtime de deploy simulado.
- [backend/docs/SEGURANCA.md](backend/docs/SEGURANCA.md): proteções, checklist de produção e riscos ainda abertos.
- [backend/docs/INTEGRACAO-BANCO.md](backend/docs/INTEGRACAO-BANCO.md): passos e contratos para integrar PostgreSQL/Prisma.
- [backend/docs/INTEGRACAO-BANCO-EXECUCAO.md](backend/docs/INTEGRACAO-BANCO-EXECUCAO.md): registro da implementação, decisões, configuração dos bancos dev/e2e e comandos de validação executados pela equipe.
- [backend/docs/INTEGRACAO-INFRA.md](backend/docs/INTEGRACAO-INFRA.md): contrato do runtime, exemplo de chamada de webhook e implantação em VPS.

### Backend: inicialização e configuração

- [backend/src/main.ts](backend/src/main.ts): ponto de entrada; instancia aplicação, Swagger conforme configuração e escuta em `0.0.0.0`.
- [backend/src/setup-app.ts](backend/src/setup-app.ts): configura Helmet, proxy confiável, validação global, CORS e encerramento gracioso; reutilizado nos testes.
- [backend/src/app.module.ts](backend/src/app.module.ts): valida configuração, configura autenticação JWT e rate limit global, registra módulos.
- [backend/src/config/env.ts](backend/src/config/env.ts): valida variáveis de ambiente e define valores padrão/regras de produção.
- [backend/src/health/health.controller.ts](backend/src/health/health.controller.ts): endpoint público de saúde.

### Backend: dados

- [backend/src/database/entities.ts](backend/src/database/entities.ts): tipos de domínio para usuário, aplicação, variável, deploy e auditoria.
- [backend/src/database/repositories.ts](backend/src/database/repositories.ts): contratos abstratos dos repositórios usados pelos serviços.
- [backend/src/database/errors.ts](backend/src/database/errors.ts): erro de domínio para conflito de unicidade.
- [backend/src/database/database.module.ts](backend/src/database/database.module.ts): vincula os contratos aos cinco repositórios Prisma atuais.
- [backend/src/database/in-memory/in-memory.store.ts](backend/src/database/in-memory/in-memory.store.ts): mapas temporários e geração de timestamps.
- [backend/src/database/in-memory/in-memory.repositories.ts](backend/src/database/in-memory/in-memory.repositories.ts): implementações de repositório em memória, normalização e regras de listagem/exclusão.

### Backend: Prisma e PostgreSQL

- [backend/prisma/schema.prisma](backend/prisma/schema.prisma): schema Prisma 6 para PostgreSQL; declara enums e os cinco modelos, mapeia nomes de colunas/tabelas para snake_case, índices, unicidades e cascata de exclusão de aplicações para variáveis/deploys.
- [backend/prisma/migrations/migration_lock.toml](backend/prisma/migrations/migration_lock.toml): registra PostgreSQL como provider das migrations; arquivo gerado pelo Prisma e versionado.
- [backend/prisma/migrations/20261222193907_init/migration.sql](backend/prisma/migrations/20261222193907_init/migration.sql): migration inicial que cria enums, tabelas, índices, constraints e relações no PostgreSQL.
- [backend/src/database/prisma/prisma.service.ts](backend/src/database/prisma/prisma.service.ts): cliente Prisma injetável no Nest; conecta ao iniciar e desconecta ao encerrar.
- [backend/src/database/prisma/users.repository.ts](backend/src/database/prisma/users.repository.ts): persistência de usuários; normaliza e-mail e expõe hash da senha somente na busca interna de credenciais.
- [backend/src/database/prisma/applications.repository.ts](backend/src/database/prisma/applications.repository.ts): persistência de aplicações, busca por dono/repositório e conversão de ausências/conflitos conforme contrato.
- [backend/src/database/prisma/env_vars.respositories.ts](backend/src/database/prisma/env_vars.respositories.ts): persistência e upsert de variáveis cifradas, com listagem ordenada e remoção.
- [backend/src/database/prisma/deployments.repository.ts](backend/src/database/prisma/deployments.repository.ts): histórico persistente de deploys, ordenação do mais recente primeiro e atualização de status.
- [backend/src/database/prisma/audit_logs.ts](backend/src/database/prisma/audit_logs.ts): grava e lista auditoria em ordem cronológica decrescente.
- [backend/src/database/prisma/errors.ts](backend/src/database/prisma/errors.ts): converte erro Prisma de unicidade `P2002` para erro de domínio e detecta registro ausente `P2025`.

### Backend: autenticação e aplicações

- [backend/src/auth/auth.controller.ts](backend/src/auth/auth.controller.ts): rotas de cadastro, login e usuário atual, com limites específicos.
- [backend/src/auth/auth.service.ts](backend/src/auth/auth.service.ts): regras de cadastro/primeiro ADMIN, hash de senha e emissão de token.
- [backend/src/auth/auth.schemas.ts](backend/src/auth/auth.schemas.ts): validação dos payloads de cadastro/login.
- [backend/src/auth/auth.module.ts](backend/src/auth/auth.module.ts): registra controller, serviço e provedor JWT.
- [backend/src/auth/auth.types.ts](backend/src/auth/auth.types.ts): tipos de autenticação e definição de sessão sem refresh token.
- [backend/src/auth/jwt-auth.provider.ts](backend/src/auth/jwt-auth.provider.ts): valida token e busca usuário atual pelo identificador.
- [backend/src/auth/auth.service.spec.ts](backend/src/auth/auth.service.spec.ts): testes das regras de autenticação/cadastro.
- [backend/src/applications/applications.controller.ts](backend/src/applications/applications.controller.ts): endpoints de CRUD de aplicações.
- [backend/src/applications/applications.service.ts](backend/src/applications/applications.service.ts): regras de proprietário/ADMIN, conflitos e auditoria.
- [backend/src/applications/applications.schemas.ts](backend/src/applications/applications.schemas.ts): valida nome, URL de repositório, branch, porta e domínio.
- [backend/src/applications/applications.module.ts](backend/src/applications/applications.module.ts): registra e exporta o serviço de aplicações.
- [backend/src/common/id-param.ts](backend/src/common/id-param.ts): schema de validação de UUID usado nos parâmetros.

### Backend: variáveis, deploy, webhook e auditoria

- [backend/src/env-vars/env-vars.controller.ts](backend/src/env-vars/env-vars.controller.ts): endpoints para listar, definir e remover variáveis.
- [backend/src/env-vars/env-vars.service.ts](backend/src/env-vars/env-vars.service.ts): autorização, mascaramento, criptografia ao salvar e descriptografia para deploy.
- [backend/src/env-vars/env-vars.module.ts](backend/src/env-vars/env-vars.module.ts): registra serviço e `SecretBox`.
- [backend/src/env-vars/secret-box.ts](backend/src/env-vars/secret-box.ts): criptografia autenticada AES-256-GCM, derivação HKDF-SHA256 e contexto associado a aplicação/chave.
- [backend/src/env-vars/secret-box.spec.ts](backend/src/env-vars/secret-box.spec.ts): testes de cifragem, integridade e separação contextual.
- [backend/src/deployments/deployments.controller.ts](backend/src/deployments/deployments.controller.ts): histórico, deploy manual, rollback e logs.
- [backend/src/deployments/deployments.service.ts](backend/src/deployments/deployments.service.ts): valida imagens, grava status, encaminha variáveis ao runtime e cria rollback/auditoria.
- [backend/src/deployments/deployments.schemas.ts](backend/src/deployments/deployments.schemas.ts): valida tags de imagem, rollback e linhas de log.
- [backend/src/deployments/deployments.module.ts](backend/src/deployments/deployments.module.ts): associa `ContainerRuntime` ao runtime simulado.
- [backend/src/deployments/runtime/container-runtime.ts](backend/src/deployments/runtime/container-runtime.ts): contrato de deploy e consulta de logs.
- [backend/src/deployments/runtime/simulated-container.runtime.ts](backend/src/deployments/runtime/simulated-container.runtime.ts): resposta simulada; não inicia container e simula falha para tag `:fail`.
- [backend/src/webhooks/webhooks.controller.ts](backend/src/webhooks/webhooks.controller.ts): rota pública do webhook, verifica assinatura do corpo bruto e valida payload.
- [backend/src/webhooks/webhooks.service.ts](backend/src/webhooks/webhooks.service.ts): encontra aplicações por repositório/branch e solicita deploy.
- [backend/src/webhooks/webhooks.schemas.ts](backend/src/webhooks/webhooks.schemas.ts): valida payload do webhook.
- [backend/src/webhooks/webhooks.module.ts](backend/src/webhooks/webhooks.module.ts): registra webhook e importa deploys.
- [backend/src/webhooks/webhook-signature.ts](backend/src/webhooks/webhook-signature.ts): assinatura/verificação HMAC-SHA256 com comparação em tempo constante.
- [backend/src/webhooks/webhook-signature.spec.ts](backend/src/webhooks/webhook-signature.spec.ts): testes de assinatura e adulteração do corpo.
- [backend/src/audit/audit.controller.ts](backend/src/audit/audit.controller.ts): rota de consulta dos registros de auditoria.
- [backend/src/audit/audit.service.ts](backend/src/audit/audit.service.ts): grava ações e limita consulta conforme perfil.
- [backend/src/audit/audit.module.ts](backend/src/audit/audit.module.ts): módulo global de auditoria.
- [backend/test/platform.e2e-spec.ts](backend/test/platform.e2e-spec.ts): fluxo e2e de autenticação, autorização, variáveis, webhook, deploy/rollback, auditoria e logs.

### Frontend: configuração, componentes e serviços

- [frontend/package.json](frontend/package.json): scripts e dependências do Next/React/Tailwind.
- [frontend/package-lock.json](frontend/package-lock.json): lockfile npm.
- [frontend/next.config.ts](frontend/next.config.ts): opções do Next, feedback de agente e integração CSS/Tailwind via Turbopack.
- [frontend/tsconfig.json](frontend/tsconfig.json): TypeScript estrito e alias `@/*`.
- [frontend/eslint.config.mjs](frontend/eslint.config.mjs): regras ESLint Next Core Web Vitals/TypeScript.
- [frontend/.gitignore](frontend/.gitignore): ignora dependências, build e ambientes locais.
- [frontend/AGENTS.md](frontend/AGENTS.md): instruções para agentes, incluindo consultar documentação local da versão Next antes de mudar código.
- [frontend/README.md](frontend/README.md): README padrão create-next-app, não descreve o produto.
- [frontend/src/app/layout.tsx](frontend/src/app/layout.tsx): layout raiz, fontes Geist, CSS global e metadados placeholders; idioma HTML atualmente `en`.
- [frontend/src/app/globals.css](frontend/src/app/globals.css): Tailwind e estilos globais/tema escuro.
- [frontend/src/app/page.tsx](frontend/src/app/page.tsx): home padrão do Next.js.
- [frontend/src/components/ui/Button.tsx](frontend/src/components/ui/Button.tsx): botão reutilizável com variantes primary, secondary e danger.
- [frontend/src/components/panel/Navbar.tsx](frontend/src/components/panel/Navbar.tsx): arquivo vazio para navegação do painel.
- [frontend/src/services/api.ts](frontend/src/services/api.ts): helper `apiFetch<T>`, URL base, bearer token de localStorage e tratamento básico de resposta.
- [frontend/src/types/index.ts](frontend/src/types/index.ts): tipos de usuário, aplicação, variável, deploy e auditoria.
- [frontend/src/mocks/apps.mock.ts](frontend/src/mocks/apps.mock.ts): dados de exemplo de aplicações/auditoria.
- [frontend/src/app/(auth)/login/page.tsx](<frontend/src/app/(auth)/login/page.tsx>): página vazia para login.
- [frontend/src/app/(auth)/register/page.tsx](<frontend/src/app/(auth)/register/page.tsx>): página vazia para cadastro.
- [frontend/src/app/(panel)/layout.tsx](<frontend/src/app/(panel)/layout.tsx>): layout vazio do grupo protegido.
- [frontend/src/app/(panel)/dashboard/page.tsx](<frontend/src/app/(panel)/dashboard/page.tsx>): dashboard vazio.
- [frontend/src/app/(panel)/new/page.tsx](<frontend/src/app/(panel)/new/page.tsx>): tela vazia para nova aplicação.
- [frontend/src/app/(panel)/audit/page.tsx](<frontend/src/app/(panel)/audit/page.tsx>): tela vazia de auditoria.
- `frontend/public/next.svg`, `vercel.svg`, `globe.svg`, `file.svg` e `window.svg`: imagens padrão do template Next/Vercel; ainda não são identidade visual do produto.

## 7. Falhas e incompatibilidades para resolver

### Funcionalidade

- As implementações em memória permanecem no repositório como alternativa/test fixture, mas o módulo atual usa Prisma. Confirmar que migrations foram aplicadas e que cada ambiente aponta para seu banco correto; sem PostgreSQL acessível, a API não consegue iniciar a conexão.
- O `.env.example` não inclui `POSTGRES_USER`, `POSTGRES_PASSWORD` e `POSTGRES_DB`, embora sejam obrigatórios para o Compose, e seu comentário ainda diz que `DATABASE_URL` será usado “quando a camada Prisma for ligada”, embora o módulo já esteja conectado.
- O teste e2e aponta para `terabits_deploy_test`; criar esse banco e aplicar migrations nele antes dos testes. Evitar apontar `TEST_DATABASE_URL` para dados de desenvolvimento/produção.
- Runtime simulado significa que deploy, logs e rollback não controlam infraestrutura real.
- Telas de login, registro, dashboard, criação e auditoria estão vazias; falta também uma página de detalhes mencionada no guia.
- `apiFetch` ainda não tem consumidores; não há fluxo frontend ponta a ponta nem testes frontend.
- README da raiz vazio; README frontend é template; CI e template de PR vazios.

### Contratos e configuração

- Tipos frontend não correspondem exatamente às entidades da API: por exemplo, nomes/roles e convenção de campos diferem; estados de deploy também não coincidem. Definir DTOs compartilhados ou mapeadores e validar com testes de contrato.
- `apiFetch` tenta ler JSON em toda resposta de sucesso; endpoints `204 No Content` podem gerar erro no cliente. Ajustar o helper para status sem corpo e preservar mensagens de erro seguras.
- Há conflito de porta padrão do Next e backend e divergência entre fallback `3001` do frontend e porta `3000` da API. Usar variáveis explícitas e documentar o mapa de portas.
- O exemplo para produção do backend diz `dist/main.js`, enquanto o script `start:prod` executa `dist/main`; confirmar o artefato gerado e uniformizar Docker/README.
- Não há `engines` no `package.json` para garantir a versão de Node adequada.
- A raiz não ignora arquivos de ambiente/artefatos em todos os locais; conferir e corrigir `.gitignore` antes de criar secrets ou Compose.
- O helper de API pressupõe respostas JSON e o tratamento de erros é genérico; distinguir respostas vazias, JSON e texto sem mostrar dados internos.

### Segurança e produção

- Tokens em `localStorage` podem ser lidos por JavaScript injetado. Priorizar sessão segura com cookie HttpOnly ou uma estratégia de curta duração com mitigação de XSS/CSRF apropriada.
- Segredo de webhook global; sem anti-replay/idempotência e payload informa repositório pelo próprio chamador.
- A propriedade do repositório não é verificada e DEV pode cadastrar repositório alheio; domínios escolhidos não estão limitados a zona permitida.
- Prefixo de imagem usa prefix matching; configurar prefixo estrito da organização (ex.: `ghcr.io/organizacao/`) e validar registry/repository/tag com política explícita.
- Limites de requisição são em memória, inadequados para múltiplas réplicas sem storage compartilhado.
- Runtime futuro recebe segredos descriptografados. Usar API Docker/Kubernetes e secrets, nunca shell concatenado; evitar privilégios de host, sockets Docker acessíveis à API pública, logs de ambiente e erros contendo dados sensíveis.
- `DATABASE_URL` e valores do Compose de exemplo são apenas referência. Trocar senhas, limitar bind/ingress, usar armazenamento de secrets e backups cifrados. Nunca commitar `.env`.
- Rotas Swagger devem ficar desativadas ou protegidas em produção; backend atrás de proxy TLS e `TRUST_PROXY` configurado somente para os proxies confiáveis.
- Configurar healthchecks, logs sem segredos, observabilidade, backups e teste de restauração antes de produção.

## 8. Roteiro recomendado para infraestrutura

1. **Definir ambientes e portas:** decidir portas locais, URLs públicas do painel/API e `CORS_ORIGIN`; registrar configuração dev/staging/prod sem valores secretos.
2. **Higienizar Git:** preencher `.gitignore` da raiz para `.env*` (permitindo apenas `.env.example`), artefatos, arquivos de estado e chaves; verificar histórico para não versionar credenciais.
3. **Banco:** integração Prisma e migration inicial já existem; validar `docker compose up -d` e migrations localmente. Para produção, configurar PostgreSQL gerenciado/privado, credenciais via secrets, política de backup/restauração e migrações no release.
4. **Build de containers:** criar Dockerfiles separados em `backend/` e `frontend/`, com builds reproduzíveis, usuário não-root, dependências mínimas, sem copiar `.env` e com healthcheck coerente. Fixar versões de base e considerar digest em produção.
5. **Compose local:** criar um Compose que suba banco, backend e frontend com rede interna, dependência por healthcheck e URLs distintas por contexto. Não publicar a porta do banco fora do host local. Em container, API fala com hostname do serviço do banco; navegador fala com URL alcançável do host para o frontend/API.
6. **CI para este repositório:** criar workflow de pull request que configure Node suportado, rode `npm ci` e lint/test/build de backend e frontend, `npm audit` e testes e2e. Não colocar tokens pessoais; usar `permissions` mínimos e fixar actions por versão confiável.
7. **CD de aplicações:** manter workflow de deploy separado da CI do monorepo. Construir/testar imagem, publicar no GHCR com tag imutável do commit e só então chamar webhook com segredo do GitHub. Evitar imprimir shell/env/secrets nos logs.
8. **Runtime real:** implementar e testar Docker/K3s com isolamento por app, limites de CPU/memória, redes e permissões mínimas, estratégia de atualização/rollback e coleta de logs sanitizada.
9. **Produção:** TLS via proxy/ingress, banco não exposto publicamente, firewall mínimo, secrets rotacionáveis, backups testados, monitoramento/alertas e procedimento de rollback.

> Não aplique os exemplos antigos de Compose/Dockerfile diretamente em produção. Eles são rascunhos documentais, usam senhas explícitas de desenvolvimento e não substituem revisão de rede, secrets, permissões e persistência.

## 9. Documentos de referência

- [Guia de arquitetura e contribuição](guia_de_arquitetura_e_contribui_o.md): organização proposta e exemplos locais.
- [README do backend](backend/README.md): rotas, execução e arquitetura atual.
- [Segurança do backend](backend/docs/SEGURANCA.md): medidas presentes, checklist e riscos conhecidos.
- [Integração PostgreSQL/Prisma](backend/docs/INTEGRACAO-BANCO.md): contrato da camada de dados e plano de integração.
- [Integração Infra/webhook](backend/docs/INTEGRACAO-INFRA.md): contrato do runtime e formato esperado do webhook.
- [README do frontend](frontend/README.md): ainda é o guia padrão do Next.js, não a documentação funcional do produto.
