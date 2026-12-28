# Próximos passos — a partir da integração das frentes

Documento derivado do **Guia do Projeto Integrador — Plataforma de Deploy Terabits**
(seções 1–9), cruzado com o estado atual deste repositório.

**Ponto de partida:** a integração com PostgreSQL/Prisma está concluída, o
frontend está ligado à API e há Dockerfiles, Compose e CI. O detalhamento do
banco está em [INTEGRACAO-BANCO-EXECUCAO.md](../backend/docs/INTEGRACAO-BANCO-EXECUCAO.md)
e o mapa completo em [Resumethecode.md](Resumethecode.md).

---

## 1. Onde estamos hoje

| Frente (guia §8) | Situação atual | O que falta |
|---|---|---|
| **Dupla Banco + Backend** | API NestJS; PostgreSQL 17; Prisma 6 com 5 tabelas, migration, 5 repositórios e e2e | Validar o fluxo real, sincronizar `WEBHOOK_SECRET` e configurar produção |
| **Dupla Frontend** | Next.js + Tailwind com landing page e telas ligadas à API | Métricas reais, testes e revisão da sessão |
| **Dupla Infra + GitHub** | Dockerfiles, Compose, CI com publicação no GHCR e base do Terraform | Ambiente de produção, `ContainerRuntime` real, CI/CD das aplicações e monitoramento |

**Limitação importante (guia §5 + [INTEGRACAO-INFRA.md §2](../backend/docs/INTEGRACAO-INFRA.md)):**
o deploy ainda é **simulado** (`SimulatedContainerRuntime`). O banco persiste os
dados, mas nenhum container de aplicação é publicado de verdade até o
`ContainerRuntime` real ser implementado.

---

## 2. Passo imediato — validar o que já foi entregue

- [x] **API com PostgreSQL/Prisma** e `backend/README.md` atualizado.
- [x] **Compose da raiz** com banco, migration, backend e frontend.
- [ ] **Validar o fluxo real no banco**:
  ```bash
  # na raiz, com backend/.env preenchido
  docker compose --env-file backend/.env up --build
  ```
  No painel (`http://localhost:3000`) ou em `http://localhost:3001/docs`:
  cadastro → login → aplicação → variável → deploy → rollback → auditoria.
  Reiniciar os serviços e confirmar que os dados continuam lá.
- [ ] **Testar o webhook assinado localmente** conforme
  [INTEGRACAO-INFRA.md §1](../backend/docs/INTEGRACAO-INFRA.md): cadastrar antes
  uma app com `repoUrl` e `branch` iguais aos do payload, conferir a assinatura
  `X-Hub-Signature-256` e usar imagem dentro de `ALLOWED_IMAGE_PREFIXES`.
- [ ] **Sincronizar o segredo do webhook** (guia §7): `PLATFORM_WEBHOOK_SECRET`
  deve ter o **mesmo valor** de `WEBHOOK_SECRET`. Não commitar o valor.
- [ ] **Revisar variáveis de produção**
  ([SEGURANCA.md](../backend/docs/SEGURANCA.md) e `.env.example`):
  `NODE_ENV=production`, `ADMIN_EMAIL`, `ALLOW_PUBLIC_REGISTRATION=false`,
  `ALLOWED_IMAGE_PREFIXES`, `CORS_ORIGIN` e `TRUST_PROXY`. Não reutilizar
  credenciais de desenvolvimento.

---

## 3. Etapa 2 — Frontend

Referência: guia **§6** e **§8**; contrato de rotas no
[README do backend](../backend/README.md#rotas-da-api) e no Swagger `/docs`.

- [x] **Login / Cadastro**, com redirecionamento para o login em `401`.
- [x] **Dashboard** com busca, link de acesso e situação de cada app.
- [x] **Novo App** com nome, `repoUrl`, branch, porta e domínio.
- [x] **Detalhes do App**: Deploys (com Rollback), Variáveis, Logs e Configurações.
- [x] **Auditoria**.
- [x] **Criação de contas** por ADMIN.
- [ ] **Aba Métricas** com dados reais (hoje são de exemplo).
- [ ] Criar testes do frontend.
- [ ] Avaliar cookie `HttpOnly` no lugar do token em `localStorage`.
- [ ] Substituir o README de template.

---

## 4. Etapa 2 — Infra + GitHub Actions

Referência: guia **§7**, **§8** e
[INTEGRACAO-INFRA.md](../backend/docs/INTEGRACAO-INFRA.md).

### 4.1 GitHub Actions #1 (do próprio projeto integrador)

- [x] Lint, testes, build e `npm audit` nos Pull Requests.
- [x] Testes e2e com PostgreSQL e o banco `terabits_deploy_test`.
- [x] Build do Compose e publicação das imagens no GHCR após push na `main`.
- [ ] Importar o ruleset da `main` e confirmar que o check `CI OK` passa
  ([BRANCHES-E-CI.md](BRANCHES-E-CI.md)).
- [ ] Fixar por SHA as actions do job de publicação.
- [ ] Definir a variável `NEXT_PUBLIC_API_URL` no GitHub.

### 4.2 Ambiente, rede e monitoramento

- [x] Dockerfiles do backend e do frontend.
- [x] Estrutura base do Terraform, ainda sem recursos.
- [ ] Decidir entre Railway e VPS com Docker/K3s e **Traefik** (domínio + HTTPS).
- [ ] Declarar os recursos e revisar o `terraform plan` antes de qualquer `apply`.
- [ ] **Prometheus + Grafana** coletando CPU, memória e saúde dos containers.

### 4.3 `ContainerRuntime` real (substitui o simulado)

- [ ] Implementar `DockerContainerRuntime` (com `dockerode`) ou runtime K3s
  seguindo `backend/src/deployments/runtime/container-runtime.ts`
  (`deploy()` + `logs()`).
- [ ] Trocar o vínculo em `backend/src/deployments/deployments.module.ts`.
- [ ] Usar `app.name`, `app.port`, `app.domain`, `imageTag` e o mapa `env`
  **já descriptografado** — **nunca** escrever `env` em log. `deploy()` deve
  lançar erro se o container não subir.
- [ ] Garantir o rollback: ele chama `deploy()` com a imagem anterior, por isso
  as tags no GHCR (SHA do commit) devem ser imutáveis.

### 4.4 GitHub Actions #2 (de cada aplicação hospedada)

- [ ] Pipeline: build → testes → imagem `ghcr.io/<owner>/<repo>:<sha>` em
  **minúsculas** → push no GHCR → chamada assinada a
  `POST https://<api>/webhooks/github` com `PLATFORM_WEBHOOK_SECRET`.
  Modelo em [INTEGRACAO-INFRA.md §1](../backend/docs/INTEGRACAO-INFRA.md).
- [ ] Regra do guia §3: se build ou testes falharem, o webhook **não** é chamado.

---

## 5. Etapa 3 — Integração e primeiro deploy automático

Referência: guia **§9, item 3**.

- [ ] **Cadastrar a aplicação de teste no painel antes do push** — o backend
  procura `repoUrl` e `branch` iguais aos do webhook; sem cadastro, responde `404`.
- [ ] Fazer `git push` no repositório de teste com o GitHub Actions #2 ativo.
- [ ] Confirmar a cadeia: Actions verde → imagem no GHCR → webhook `200` →
  deploy `SUCCESS` → auditoria com `DEPLOY` e usuário `github-actions` → app no
  ar com HTTPS.

---

## 6. Etapa 4 — Rollback, logs, monitoramento e validação final

Referência: guia **§9, item 4**.

- [ ] Testar o **botão de rollback** (no runtime simulado, a tag `:fail` simula quebra).
- [ ] Validar os **logs no painel sem acesso SSH**
  (`GET /applications/:id/logs?lines=100`).
- [ ] Conectar as **métricas** Prometheus/Grafana à aba Métricas.
- [ ] Fazer um teste completo como um cliente da Terabits
  (cadastro → login → app → variáveis → push → deploy → rollback → auditoria).
- [ ] Revisar os riscos em [SEGURANCA.md §5](../backend/docs/SEGURANCA.md) e no
  fim do [README do backend](../backend/README.md).

---

## 7. Resumo da ordem (quem depende de quem)

```text
Banco + Backend (CONCLUÍDO) ── Frontend (TELAS LIGADAS) ── CI e imagens (CONFIGURADOS)
                                   │
                                   ▼
                    Validar o fluxo completo com Compose
                                   │
                                   ▼
                    Infra de produção + ContainerRuntime real
                                   │
                                   ▼
                    Etapa 3: primeiro deploy automático (push → GHCR → webhook)
                                   │
                                   ▼
                    Etapa 4: rollback, logs, métricas e validação final
```

**Dependências críticas:**
- O Actions #2 depende do `WEBHOOK_SECRET` sincronizado com o backend.
- O primeiro deploy automático depende da app cadastrada no painel antes do push
  e do `ContainerRuntime` real ligado.
- A produção depende da decisão sobre o destino da infraestrutura.