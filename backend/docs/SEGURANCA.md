# Segurança do Backend

Este documento registra o que o backend faz para se proteger, como a varredura de segurança foi feita, o que configurar antes de ir para produção e os riscos que ainda existem.

Última revisão: 21/12/2026.

---

## 1. Resumo

| Item | Situação |
|---|---|
| Vulnerabilidades em dependências (`npm audit`) | **0** |
| Rotas protegidas por login | Todas, exceto `/health`, `/auth/login`, `/auth/register` e `/webhooks/github` (este exige assinatura) |
| Senhas de usuários | Hash com scrypt, nunca guardadas nem devolvidas em texto |
| Variáveis de ambiente das apps | Criptografadas com AES-256-GCM, nunca devolvidas pela API |
| Força bruta no login | Bloqueada (5 tentativas por minuto por IP) |
| Testes de segurança automatizados | Sim, rodam com `npm test` e `npm run test:e2e` |

---

## 2. Como a varredura foi feita

1. **Dependências:** `npm audit` no projeto inteiro.
   - Foram encontradas 7 vulnerabilidades, todas em pacotes de desenvolvimento:
     - o `@nestjs/mau` (cliente da nuvem paga do Nest, que não usamos), que puxava `undici` vulnerável. **Foi removido.**
     - o `minimatch` usado pelo `@nestjs/cli`. **Foi corrigido** forçando uma versão segura (`overrides` no `package.json`).
   - Resultado final: `found 0 vulnerabilities`.
2. **Revisão do código** contra as falhas mais comuns em APIs: acesso indevido aos dados de outro usuário, injeção, vazamento de segredos, força bruta, configuração insegura e confiança em dados que vêm do cliente.
3. **Testes:** cada proteção abaixo tem teste automatizado. Os principais estão em [test/platform.e2e-spec.ts](../test/platform.e2e-spec.ts) e [src/auth/auth.service.spec.ts](../src/auth/auth.service.spec.ts).

> Para repetir a varredura: `npm audit`, `npm test` e `npm run test:e2e`. O ideal é o GitHub Actions #1 rodar esses três comandos em todo Pull Request.

---

## 3. O que está protegido e como

### Login e acesso

| Proteção | Como funciona | Arquivo |
|---|---|---|
| Toda rota exige login | Guarda global do `@nestjs/authentication`. Só as rotas marcadas com `@Public()` são abertas. | [app.module.ts](../src/app.module.ts) |
| Token JWT | Assinado com HS256 e um segredo de pelo menos 32 caracteres. Expira em 1h (`JWT_TTL`). | [app.module.ts](../src/app.module.ts) |
| Cargo sempre atualizado | O cargo (ADMIN/DEV) **não fica dentro do token**: o usuário é carregado do banco a cada requisição. Rebaixar ou apagar alguém vale na hora. | [jwt-auth.provider.ts](../src/auth/jwt-auth.provider.ts) |
| Senhas | Hash com scrypt. A senha precisa ter pelo menos 8 caracteres, e o hash nunca sai do repositório. | [auth.service.ts](../src/auth/auth.service.ts) |
| Não denuncia e-mails cadastrados | O login demora o mesmo tempo e dá a mesma mensagem com e-mail inexistente ou senha errada. | [auth.service.ts](../src/auth/auth.service.ts) |
| Força bruta | Login: 5 tentativas por minuto por IP. Cadastro: 10 por minuto. Resto da API: 120 por minuto. Passou disso, responde `429`. | [auth.controller.ts](../src/auth/auth.controller.ts) |
| Ninguém se cadastra já como ADMIN | O campo `role` enviado no cadastro é ignorado: o Zod descarta campos desconhecidos. | [auth.schemas.ts](../src/auth/auth.schemas.ts) |
| Primeiro ADMIN reservado | Com `ADMIN_EMAIL`, só esse e-mail pode ser o primeiro cadastro. **É obrigatório em produção**, para ninguém de fora se cadastrar primeiro e virar dono da plataforma. | [auth.service.ts](../src/auth/auth.service.ts) |
| Cadastro fechado em produção | Em produção, só um ADMIN logado cria contas novas, a menos que `ALLOW_PUBLIC_REGISTRATION=true`. | [auth.service.ts](../src/auth/auth.service.ts) |

### Isolamento entre usuários

| Proteção | Como funciona |
|---|---|
| Cada um só vê o que é seu | Toda rota de aplicação, variável, deploy e log passa por `ApplicationsService.getAccessible()`: DEV só acessa as apps dele, ADMIN acessa todas. |
| Não revela o que existe | Uma app de outra pessoa responde **404**, não 403. Assim ninguém descobre ids de apps alheias por tentativa. |
| Auditoria por usuário | DEV vê só as próprias ações em `/audit-logs`. |

### Segredos (variáveis de ambiente das apps)

| Proteção | Como funciona |
|---|---|
| Criptografia | AES-256-GCM, com um IV novo a cada valor e chave derivada do `ENCRYPTION_KEY` (HKDF-SHA256). [secret-box.ts](../src/env-vars/secret-box.ts) |
| Valor preso à app e à chave | O texto cifrado leva a app e o nome da variável como "dados autenticados". Se alguém copiar o valor de uma linha do banco para outra, ele não abre. |
| Detecção de adulteração | Se o valor for alterado no banco, a descriptografia falha em vez de devolver lixo. |
| Nunca aparece aberto | A API devolve `********`. Logs e auditoria mostram só o **nome** da variável. Os valores são abertos apenas no momento do deploy, para entregar ao container. |

### Deploy e webhook

| Proteção | Como funciona |
|---|---|
| Webhook assinado | `POST /webhooks/github` só aceita requisições com `X-Hub-Signature-256` válida (HMAC-SHA256 do corpo com o `WEBHOOK_SECRET`). A assinatura é conferida **antes** de ler o corpo, com comparação em tempo constante. [webhook-signature.ts](../src/webhooks/webhook-signature.ts) |
| Só imagens do registry permitido | O deploy recusa imagens que não comecem com `ALLOWED_IMAGE_PREFIXES` (padrão `ghcr.io/`). Isso impede rodar uma imagem qualquer da internet, como um minerador de criptomoeda, no servidor. Vale para deploy manual, webhook e rollback. |
| Histórico imutável | O rollback cria um **novo** registro e nunca apaga o histórico. Tudo fica na auditoria. |

### Entrada de dados e HTTP

| Proteção | Como funciona |
|---|---|
| Validação de tudo | Corpo, parâmetros e query são validados com Zod: nomes, URLs, portas, domínios, chaves de variável, tags de imagem e ids (UUID). Dado inválido responde `400`. |
| Sem SQL manual | O acesso a dados passa por repositórios (e futuramente pelo Prisma, que usa consultas parametrizadas). |
| Cabeçalhos de segurança | `helmet`: esconde `X-Powered-By`, ativa `X-Content-Type-Options: nosniff`, CSP, HSTS e bloqueio de iframe. [setup-app.ts](../src/setup-app.ts) |
| CORS restrito | Só a origem do frontend (`CORS_ORIGIN`) pode chamar a API pelo navegador. |
| Erros sem detalhes internos | Erros inesperados respondem `500` genérico, sem stack trace. |
| Swagger desligado em produção | O mapa da API (`/docs`) não fica público em produção (`SWAGGER_ENABLED`). |
| Configuração validada | A API **não sobe** com segredo curto, variável faltando ou sem `ADMIN_EMAIL` em produção. [env.ts](../src/config/env.ts) |
| Segredos fora do git | O `.env` está no `.gitignore`, e o `.env.example` só tem valores de exemplo. |

---

## 4. Checklist antes de ir para produção

- [ ] `NODE_ENV=production`
- [ ] `JWT_SECRET`, `ENCRYPTION_KEY` e `WEBHOOK_SECRET` **diferentes entre si**, gerados com `openssl rand -hex 32` e guardados como secrets (nunca no repositório)
- [ ] **Backup do `ENCRYPTION_KEY`**: se ele for perdido ou trocado, as variáveis salvas não abrem mais
- [ ] `ADMIN_EMAIL` definido, e o admin se cadastra logo depois do primeiro deploy
- [ ] `ALLOWED_IMAGE_PREFIXES` apontando só para a organização (ex.: `ghcr.io/terabits/`)
- [ ] `CORS_ORIGIN` com o endereço real do painel
- [ ] API atrás do Traefik com **HTTPS**, e `TRUST_PROXY` com o endereço do Traefik
- [ ] Porta da API e do PostgreSQL **fechadas no firewall**: só o Traefik fala com a API, e só a API fala com o banco
- [ ] Usuário do PostgreSQL com senha forte e sem acesso de fora da VPS
- [ ] GitHub Actions #1 rodando `npm audit`, `npm test` e `npm run test:e2e` em todo PR

---

## 5. Riscos conhecidos e próximos passos

Estes pontos **ainda não estão resolvidos**. Eles são aceitáveis para a fase atual (uso interno da Terabits), mas precisam ser tratados antes de abrir a plataforma para clientes:

| Risco | Impacto | Como resolver |
|---|---|---|
| **Um único `WEBHOOK_SECRET` para todos os repositórios.** O campo `repository` do webhook é informado por quem chama. | Quem tiver o segredo (todo repo de cliente que usa o Actions #2) pode pedir deploy de uma imagem permitida em **outra** aplicação. | Segredo de webhook **por aplicação**, gerado no cadastro da app e mostrado uma vez só. |
| **Qualquer DEV pode cadastrar uma app com o repositório de outra pessoa.** | O push dessa outra pessoa também faria deploy na app dele. | Verificar a posse do repositório pelo GitHub (OAuth ou GitHub App) ou tornar `repoUrl + branch` único. Com o cadastro fechado em produção, o risco fica restrito a funcionários. |
| **Qualquer DEV escolhe qualquer domínio** (ex.: o domínio principal da empresa). | Poderia "sequestrar" um endereço no Traefik. | Só aceitar subdomínios de um domínio base (ex.: `*.apps.terabits.com.br`). Domínios próprios, só com aprovação de ADMIN. |
| **Token não pode ser cancelado antes de expirar.** | Um token vazado vale até expirar (1h). Rebaixar ou apagar o usuário funciona na hora, mas trocar a senha não derruba sessões abertas. | Manter o `JWT_TTL` curto. Se precisar, adotar refresh tokens com revogação (o `@nestjs/authentication` já suporta). |
| **Limite de tentativas em memória.** | Com mais de uma instância da API, cada uma conta separado. | Guardar a contagem no Redis (`@nestjs/throttler` com storage Redis). |
| **Dois cadastros exatamente ao mesmo tempo com o banco vazio** podem criar dois ADMIN. | Baixo: com `ADMIN_EMAIL` em produção, só o e-mail do admin passa nessa hora. | Constraint no banco, ou criar o admin por script. |
| **Execução do container (Infra).** | Os valores das variáveis chegam abertos ao `ContainerRuntime`. | A implementação real **não pode** montar comandos de shell com esses valores (risco de injeção), nem escrever os valores em log. Use a API do Docker/K3s, com as variáveis como parâmetros ou Secrets. |
| **Sem confirmação de e-mail nem recuperação de senha.** | Recuperação de senha depende de um ADMIN. | Usar os recursos de e-mail do `@nestjs/authentication` quando houver serviço de e-mail. |

---

## 6. Encontrou um problema de segurança?

Não abra uma issue pública. Avise o líder da equipe diretamente, descrevendo como reproduzir.
