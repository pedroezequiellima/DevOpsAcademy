# Guia de Arquitetura, Organização e Desenvolvimento — Plataforma de Deploy Terabits

Bem-vindo(a) ao repositório **DevOpsAcademy** (Plataforma de Deploy e Automação da Terabits).  
Este documento é o **passo a passo oficial da equipe** para saber exatamente **onde criar cada arquivo**, como subir o ambiente com Docker, como rodar os projetos localmente e como fazer **Frontend, Backend e Banco de Dados** se comunicarem.

---

## 1. Visão Geral da Estrutura de Pastas (Monorepo)

Todos os projetos da plataforma vivem neste mesmo repositório. Cada dupla deve trabalhar **apenas dentro da sua respectiva pasta** (salvo acordos em Pull Request):

```text
DevOpsAcademy/
├── .github/
│   ├── workflows/
│   │   └── ci.yaml                 # GitHub Actions #1 (valida o código da nossa equipe)
│   └── pull_request_template.md    # Modelo padrão de PR
│
├── backend/                        # API principal (NestJS + TypeScript + Prisma)
│   ├── prisma/                     # <-- ONDE A DUPLA DE BANCO VAI TRABALHAR
│   │   ├── schema.prisma           # Definição das 5 tabelas do PostgreSQL
│   │   └── migrations/             # Histórico gerado pelo Prisma Migrate
│   ├── src/
│   │   ├── auth/                   # Login, cadastro e JWT
│   │   ├── applications/           # CRUD das aplicações hospedadas
│   │   ├── env-vars/               # Variáveis de ambiente criptografadas
│   │   ├── deployments/            # Deploy, rollback e runtime de containers
│   │   ├── webhooks/               # Rota /webhooks/github (recebe aviso do Actions #2)
│   │   ├── audit/                  # Logs de auditoria (quem fez deploy/rollback)
│   │   ├── database/               # Repositórios e conexão com o banco
│   │   ├── health/                 # Healthcheck da API
│   │   └── main.ts                 # Ponto de entrada do servidor
│   ├── test/                       # Testes E2E
│   ├── Dockerfile                  # Dockerfile EXCLUSIVO do Backend
│   ├── .env.example                # Modelo de variáveis de ambiente
│   └── package.json
│
├── frontend/                       # Painel Web (Next.js + React + Tailwind CSS)
│   ├── public/                     # Imagens e ícones estáticos
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/             # Telas de Login e Cadastro
│   │   │   └── (panel)/            # Dashboard, Novo App, Detalhes e Auditoria
│   │   ├── components/             # Componentes reutilizáveis (Navbar, Button, etc.)
│   │   ├── services/api.ts         # Comunicação HTTP com o Backend
│   │   ├── mocks/                  # Dados fictícios (enquanto a API não integra)
│   │   └── types/                  # Tipagens TypeScript
│   ├── Dockerfile                  # Dockerfile EXCLUSIVO do Frontend
│   ├── .env.example                # Modelo de variáveis (ex: NEXT_PUBLIC_API_URL)
│   └── package.json
│
├── docs/                           # Documentação geral do projeto
│   └── GUIA-EQUIPE.md              # Este arquivo
│
├── docker-compose.yaml             # Sobe Banco + Backend + Frontend juntos localmente
├── .gitignore                      # Arquivos ignorados pelo Git (.env, node_modules, etc.)
└── README.md                       # Resumo e comandos rápidos
```

---

## 2. Dockerfile: Um na raiz ou um para cada aplicação?

**Resposta curta:** **Dois Dockerfiles separados** — um em `backend/Dockerfile` e outro em `frontend/Dockerfile`.

### Por que não usar um único Dockerfile na raiz?
1. **Stacks e builds diferentes:** O Backend roda NestJS (compila para `dist/` e sobe um servidor Node puro). O Frontend roda Next.js (precisa de build específico do Next e variáveis `NEXT_PUBLIC_*`).
2. **Imagens menores e deploys independentes:** No **GHCR (GitHub Container Registry)** e na VPS (Docker/K3s), o Backend e o Frontend são publicados como imagens separadas. Se só o Frontend mudar, você não precisa reconstruir o Backend.
3. **Padrão de produção:** É exatamente o modelo que a plataforma da Terabits vai exigir das aplicações hospedadas.

### Como criar (Dupla de Infra + GitHub Actions)

#### `backend/Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Quando o Prisma estiver configurado, descomente a linha abaixo:
# RUN npx prisma generate
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
# Se usar Prisma em produção, copie também /app/prisma e o client gerado
EXPOSE 3001
CMD ["node", "dist/main.js"]
```

#### `frontend/Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_API_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["npm", "run", "start"]
```

---

## 3. Onde fica e como fazer o `docker-compose.yaml`?

**Resposta curta:** Deve existir **um único `docker-compose.yaml` na pasta raiz (`DevOpsAcademy/docker-compose.yaml`)**.  
Ele é o responsável por subir o **PostgreSQL**, o **Backend** e o **Frontend** na mesma rede interna para desenvolvimento local.

### `docker-compose.yaml` (na raiz)
```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: terabits-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: terabits
      POSTGRES_PASSWORD: terabits_dev_password
      POSTGRES_DB: devops_academy
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U terabits -d devops_academy"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: terabits-backend
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      NODE_ENV: development
      PORT: 3001
      DATABASE_URL: postgresql://terabits:terabits_dev_password@postgres:5432/devops_academy?schema=public
      CORS_ORIGIN: http://localhost:3000
    ports:
      - "3001:3001"

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        NEXT_PUBLIC_API_URL: http://localhost:3001
    container_name: terabits-frontend
    restart: unless-stopped
    depends_on:
      - backend
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:3001
    ports:
      - "3000:3000"

volumes:
  pgdata:
```

> **Atenção:** Repare que dentro do Docker, o Backend acessa o banco pelo nome do serviço (`@postgres:5432`), e **não** por `localhost:5432`.

---

## 4. Banco de Dados: Onde criar os arquivos no Backend?

Quem for trabalhar com o **PostgreSQL + Prisma** deve criar tudo dentro de **`backend/`**:

1. **Instalar o Prisma dentro de `backend/`:**
   ```bash
   cd backend
   npm install prisma --save-dev
   npm install @prisma/client
   npx prisma init
   ```
2. **Onde o arquivo de tabelas vai ficar:**
   * O comando `npx prisma init` vai criar a pasta **`backend/prisma/`** e o arquivo **`backend/prisma/schema.prisma`**.
   * É nesse arquivo (`backend/prisma/schema.prisma`) que você deve declarar as **5 tabelas principais** do projeto:
     * `users` (id, nome, email, senha criptografada, cargo `ADMIN`/`DEV`)
     * `applications` (id, nome, repo_url, branch, porta, dominio, user_id)
     * `env_vars` (id, chave, valor criptografado, application_id)
     * `deployments` (id, image_tag, status, data, application_id)
     * `audit_logs` (id, usuario, acao, detalhes, data_hora)
3. **Gerar as tabelas no PostgreSQL local:**
   * Primeiro suba o banco com `docker compose up -d postgres` (na raiz).
   * Configure `DATABASE_URL` no arquivo `backend/.env` apontando para `localhost`:
     ```env
     DATABASE_URL="postgresql://terabits:terabits_dev_password@localhost:5432/devops_academy?schema=public"
     ```
   * Rode a migration dentro de `backend/`:
     ```bash
     cd backend
     npx prisma migrate dev --name init
     ```
4. **Onde conectar o Prisma nos serviços do NestJS:**
   * Crie o `PrismaService` e atualize o módulo em **`backend/src/database/`** (ex: `backend/src/database/prisma.service.ts`), substituindo gradualmente os repositórios `in-memory/` existentes.

---

## 5. Como baixar as dependências e rodar os projetos

Você tem duas opções: rodar **tudo via Docker** ou rodar **só o banco no Docker e os apps no terminal** (recomendado para programar com hot-reload).

### Opção A — Recomendada para programar (Hot-Reload)
1. **Subir apenas o PostgreSQL no Docker** (na raiz do projeto):
   ```bash
   docker compose up -d postgres
   ```
2. **Instalar e rodar o Backend** (Terminal 1):
   ```bash
   cd backend
   cp .env.example .env      # ajuste as variáveis se necessário
   npm install
   npm run start:dev
   ```
   O Backend ficará disponível em `http://localhost:3001`.
3. **Instalar e rodar o Frontend** (Terminal 2):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   O Frontend ficará disponível em `http://localhost:3000`.

### Opção B — Subir tudo com Docker Compose
Na raiz do projeto (`DevOpsAcademy/`):
```bash
docker compose up --build
```
Para derrubar os containers:
```bash
docker compose down
```

---

## 6. Como fazer os projetos se comunicarem?

A comunicação segue o fluxo: **Navegador (Frontend) → API (Backend) → PostgreSQL (Banco)**.

1. **Frontend → Backend (`frontend/src/services/api.ts`):**
   * Crie o arquivo `frontend/.env.local` com:
     ```env
     NEXT_PUBLIC_API_URL=http://localhost:3001
     ```
   * No arquivo `frontend/src/services/api.ts`, use `process.env.NEXT_PUBLIC_API_URL` como `baseURL` nas chamadas `fetch` ou `axios`.
   * **Nunca** fixe `http://localhost:3001` direto no código das telas; em produção (VPS/Traefik), essa variável será o domínio da API (ex: `https://api.terabits.com.br`).
2. **CORS no Backend (`backend/src/setup-app.ts` ou `main.ts`):**
   * O Backend precisa liberar requisições vindas do endereço do Frontend (`http://localhost:3000` em dev, ou o domínio real em prod) via `app.enableCors(...)`.
3. **Backend → Banco de Dados:**
   * Quando rodando **no terminal** (`npm run start:dev`), use `localhost:5432` no `backend/.env`.
   * Quando rodando **dentro do Docker** (`docker compose up`), o próprio `docker-compose.yaml` injeta `postgres:5432`.

---

## 7. Resumo por Dupla: Onde cada um trabalha?

| Dupla | Pastas principais | Primeira entrega |
| :--- | :--- | :--- |
| **Banco + Backend** | `backend/prisma/` e `backend/src/` | 5 tabelas no `schema.prisma`, Swagger ativo e login/cadastro JWT funcionando no PostgreSQL. |
| **Frontend** | `frontend/src/app/`, `frontend/src/components/` e `frontend/src/services/` | 5 telas (Login/Cadastro, Dashboard, Novo App, Detalhes com 4 abas e Auditoria) conectadas à API. |
| **Infra + GitHub Actions** | `backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yaml` e `.github/workflows/` | Dockerfiles validados, Compose funcional, pipeline **GitHub Actions #1** (CI do nosso repo) verde e **GitHub Actions #2** (deploy dos apps via GHCR + Webhook). |

---

## 8. Fluxo de Git e Branches da Equipe

* **`main`** é a branch protegida. **Ninguém faz `push` direto na `main`.**
* Antes de começar uma tarefa, atualize sua `main` e crie uma branch com nome claro:
  ```bash
  git checkout main
  git pull origin main
  git checkout -b feat/nome-da-tarefa
  ```
* Use **Conventional Commits** com escopo:
  * `feat(frontend): cria aba de logs na tela de detalhes`
  * `feat(backend): adiciona schema prisma com as 5 tabelas`
  * `fix(backend): corrige cors para localhost:3000`
  * `chore(infra): adiciona dockerfiles e docker-compose`
* Ao terminar, abra um **Pull Request** para a `main` e aguarde o check do GitHub Actions ficar verde antes de fazer merge.