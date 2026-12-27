# Próximos passos — a partir da integração com PostgreSQL

Documento derivado do **Guia do Projeto Integrador — Plataforma de Deploy Terabits**
(seções 1–9), cruzado com o estado atual deste repositório.

**Ponto de partida:** a frente **Banco + Backend** concluiu a integração com
PostgreSQL/Prisma (Etapas 1 e 2 do guia, no que cabe ao banco). O detalhamento
do que foi feito está em [backend/docs/INTEGRACAO-BANCO-EXECUCAO.md](backend/docs/INTEGRACAO-BANCO-EXECUCAO.md).

---

## 1. Onde estamos hoje

| Frente (guia §8) | Situação atual | O que falta |
|---|---|---|
| **Dupla Banco + Backend** | API NestJS completa e testada; PostgreSQL 17 via Docker; Prisma 6 com 5 tabelas, migration, 5 repositórios e e2e isolado (`terabits_deploy_test`); chaves rotacionadas; `backend/README.md` atualizado | Consolidar/commitar, sincronizar `WEBHOOK_SECRET` com a Infra, validar fluxo real no banco e configurar produção |
| **Dupla Frontend** | Ainda não existe pasta `frontend/` neste repositório | Criar Next.js + Tailwind com as 5 telas (§6), primeiro mockado e depois ligado à API |
| **Dupla Infra + GitHub** | Ainda não há `.github/workflows/`, Dockerfile, VPS, Traefik nem monitoramento neste repositório | GitHub Actions #1 e #2, GHCR, VPS + Docker/K3s + Traefik, `ContainerRuntime` real, Prometheus + Grafana |

**Limitação importante (guia §5 + `docs/INTEGRACAO-INFRA.md` §2):** o deploy ainda é
**simulado** (`SimulatedContainerRuntime`). O banco já persiste tudo, mas nenhum
container de aplicação é publicado de verdade até a Dupla Infra implementar o
`ContainerRuntime`.

---

## 2. Passo imediato — consolidar a entrega do Banco + Backend

Antes de partir para as outras frentes, fechar a entrega desta dupla:

- [x] **Atualizar `backend/README.md`**: status ajustado para PostgreSQL/Prisma,
  instruções de `docker compose`/Prisma, estrutura de `prisma/` e tarefa "Banco"
  marcada como concluída.
- [ ] **Validar o fluxo real no banco** (prova de que não é mais em memória):
  ```bash
  cd backend
  docker compose up -d          # Postgres local, se estiver parado
  npm run start:dev
  ```
  Em `http://localhost:3000/docs`: `POST /auth/register` → `POST /auth/login` →
  `POST /applications` → `PUT /applications/:id/env-vars/:KEY` →
  `POST /applications/:id/deployments` → `POST /applications/:id/rollback` →
  `GET /audit-logs`. Reiniciar a API e confirmar que os dados continuam lá.
- [ ] **Testar o webhook assinado localmente** conforme
  [backend/docs/INTEGRACAO-INFRA.md §1](backend/docs/INTEGRACAO-INFRA.md):
  cadastrar antes uma app com `repoUrl` igual ao `repository` do payload e
  `branch` igual à enviada; conferir assinatura `X-Hub-Signature-256` e tag de
  imagem dentro de `ALLOWED_IMAGE_PREFIXES`.
- [ ] **Sincronizar o segredo do webhook com a Dupla Infra + GitHub Actions**
  (guia §7): o secret `PLATFORM_WEBHOOK_SECRET` do GitHub Actions #2 deve ter o
  **mesmo valor** do `WEBHOOK_SECRET` do `backend/.env`. Combinar o canal de
  entrega sem commitar o valor.
- [ ] **Revisar variáveis de produção** (`backend/docs/SEGURANCA.md` e `.env.example`):
  `NODE_ENV=production`, `ADMIN_EMAIL` obrigatório,
  `ALLOW_PUBLIC_REGISTRATION=false`, `ALLOWED_IMAGE_PREFIXES`, `CORS_ORIGIN`,
  `TRUST_PROXY`. Não reutilizar credenciais de dev nem o `DATABASE_URL` local.

---

## 3. Etapa 2 (em paralelo) — Dupla Frontend

Referência: guia **§6** e **§8**; contrato de rotas em
[backend/README.md](backend/README.md#rotas-da-api) e Swagger `/docs`.

Criar `frontend/` com **Next.js + React + Tailwind CSS**, rodando na **porta 3001**
(padrão do `CORS_ORIGIN` do backend). As 5 telas:

- [ ] **Login / Cadastro** — guardar `accessToken`; redirecionar para login em `401`.
- [ ] **Dashboard (Lista de Apps)** — nome, link de acesso, status Online/Erro.
- [ ] **Novo App** — formulário com nome, `repoUrl`, branch, porta e domínio.
- [ ] **Detalhes do App** — 4 abas: **Deploys** (histórico + botão de Rollback),
  **Variáveis de Ambiente** (chave/valor; a API devolve sempre `********`),
  **Logs** (saída do container) e **Métricas** (Prometheus/Grafana).
- [ ] **Auditoria** — quem fez deploy/rollback e quando.

Ordem recomendada pelo guia §6:
1. [ ] Montar as telas com **dados mockados** para validar o visual rapidamente.
2. [ ] Ligar cada tela às rotas reais (`NEXT_PUBLIC_API_URL`, header
  `Authorization: Bearer <token>`).

---

## 4. Etapa 2 (em paralelo) — Dupla Infra + GitHub Actions

Referência: guia **§7**, **§8** e
[backend/docs/INTEGRACAO-INFRA.md](backend/docs/INTEGRACAO-INFRA.md).

### 4.1 GitHub Actions #1 (do próprio projeto integrador)

Fica nos repositórios `backend` e `frontend` da plataforma; roda em cada PR:

- [ ] `npm ci`, `npm run lint`, `npm test`, `npm run build` (e `npm audit`).
- [ ] Para o `npm run test:e2e` passar no CI, o job precisa de PostgreSQL e do
  banco `terabits_deploy_test` com a migration aplicada:
  ```bash
  DATABASE_URL='.../terabits_deploy_test?schema=public' npx prisma migrate deploy
  ```
  e `DATABASE_URL` / `TEST_DATABASE_URL` configurados como secrets/vars do repo
  (nunca hardcode de senha no workflow).

### 4.2 VPS, rede e monitoramento

- [ ] VPS Linux com firewall, Docker/K3s e **Traefik** (domínio próprio + HTTPS
  automático); GHCR configurado para pull das imagens.
- [ ] **Prometheus + Grafana** coletando CPU, memória e saúde dos containers.
- [ ] Dockerfiles base das aplicações e da própria API.

### 4.3 `ContainerRuntime` real (substitui o simulado)

- [ ] Implementar `DockerContainerRuntime` (com `dockerode`) ou runtime K3s
  seguindo `src/deployments/runtime/container-runtime.ts` (`deploy()` + `logs()`).
- [ ] Trocar o vínculo em `src/deployments/deployments.module.ts`:
  `{ provide: ContainerRuntime, useClass: DockerContainerRuntime }`.
- [ ] Usar `app.name`, `app.port`, `app.domain`, `imageTag` e o mapa `env`
  **já descriptografado** — **nunca** escrever `env` em log; `deploy()` deve
  lançar erro se o container não subir (o deploy vira `FAILED`).
- [ ] Garantir que o rollback funcione sem código extra: ele chama `deploy()`
  com a imagem anterior, por isso as tags no GHCR (SHA do commit) são imutáveis.

### 4.4 GitHub Actions #2 (de cada aplicação hospedada)

- [ ] Pipeline: build → testes → imagem `ghcr.io/<owner>/<repo>:<sha>` em
  **minúsculas** → push no GHCR → chamada assinada a
  `POST https://<api>/webhooks/github` com `PLATFORM_WEBHOOK_SECRET`.
  Modelo pronto em [INTEGRACAO-INFRA.md §1](backend/docs/INTEGRACAO-INFRA.md).
- [ ] Regra do guia §3: se build ou testes falharem, o passo do webhook **não**
  executa e a versão quebrada não vai ao ar.

---

## 5. Etapa 3 — Integração e primeiro deploy automático

Referência: guia **§9, item 3**.

- [ ] **Cadastrar a aplicação de teste no painel antes do push** — o backend
  procura `repoUrl = https://github.com/<repository>` (case-insensitive) e
  `branch` igual à do webhook; sem cadastro prévio, responde `404`.
- [ ] Fazer `git push` no repositório de teste com o GitHub Actions #2 ativo.
- [ ] Confirmar a cadeia completa: Actions verde → imagem no GHCR → webhook
  `200` → linha em `deployments` com `SUCCESS` → `audit_logs` com `DEPLOY` e
  usuário `github-actions` → app no ar com HTTPS via Traefik.

---

## 6. Etapa 4 — Rollback, logs, monitoramento e validação final

Referência: guia **§9, item 4**.

- [ ] Testar o **botão de rollback** voltando para uma versão anterior (com o
  runtime simulado, a tag `:fail` simula quebra; no runtime real, um container
  que falha gera `FAILED` e o rollback aponta para a última tag estável).
- [ ] Validar a leitura de **logs no painel sem acesso SSH**
  (`GET /applications/:id/logs?lines=100`).
- [ ] Conectar as **métricas** Prometheus/Grafana à aba Métricas.
- [ ] Fazer um teste completo como se fosse um cliente real da Terabits
  (cadastro → login → app → variáveis → push → deploy → rollback → auditoria).
- [ ] Revisar os riscos e pendências em
  [backend/docs/SEGURANCA.md §5](backend/docs/SEGURANCA.md) e no fim do
  [backend/README.md](backend/README.md): cargo de usuários por ADMIN, logs em
  tempo real (SSE), segredo de webhook por app, posse de repositório e domínios.

---

## 7. Resumo da ordem (quem depende de quem)

```text
Banco + Backend (CONCLUÍDO)
   │  commit + README + sincronizar WEBHOOK_SECRET + validação real
   ├──▶ Frontend (telas mockadas → rotas reais) ──────────────┐
   └──▶ Infra (Actions #1, VPS/Traefik, ContainerRuntime,     │
               Actions #2 + PLATFORM_WEBHOOK_SECRET) ─────────┤
                                                             ▼
                         Etapa 3: primeiro deploy automático (push → GHCR → webhook)
                                                             │
                                                             ▼
                         Etapa 4: rollback, logs, métricas e validação final
```

**Dependências críticas:**
- O Actions #2 depende do `WEBHOOK_SECRET` sincronizado com o backend.
- O primeiro deploy automático depende da app estar cadastrada no painel antes
  do push e do `ContainerRuntime` real estar ligado.
- O CI do backend depende do banco `terabits_deploy_test` criado e migrado.
