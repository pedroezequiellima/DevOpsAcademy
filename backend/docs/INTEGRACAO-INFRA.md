# Integração com a Infra (GitHub Actions #2 e Docker/K3s)

Este guia é para a dupla de Infra + GitHub Actions. Ele mostra os dois pontos em que o backend conversa com o trabalho de vocês.

---

## 1. GitHub Actions #2 → webhook do backend

Depois de fazer o build, rodar os testes e publicar a imagem no GHCR, o workflow de cada aplicação hospedada avisa o backend:

```
POST https://<api-da-plataforma>/webhooks/github
Content-Type: application/json
X-Hub-Signature-256: sha256=<HMAC-SHA256 do corpo, usando o WEBHOOK_SECRET>

{
  "repository": "terabits/minha-api",
  "branch": "main",
  "imageTag": "ghcr.io/terabits/minha-api:3f2a1bc..."
}
```

| Resposta | Significado |
|---|---|
| `200` | Deploy feito. O corpo traz `{ deployments: [...] }` com o status de cada um (`SUCCESS` ou `FAILED`). |
| `401` | Assinatura errada ou ausente (confira o `WEBHOOK_SECRET`). |
| `400` | Corpo inválido. |
| `404` | Nenhuma aplicação cadastrada no painel para esse repositório + branch. |

O backend procura as aplicações em que `repoUrl` é `https://github.com/<repository>` (sem diferenciar maiúsculas) e `branch` é igual à enviada. Por isso a aplicação precisa estar **cadastrada no painel antes**.

### Exemplo de passo final do workflow

O secret `PLATFORM_WEBHOOK_SECRET` tem que ter o **mesmo valor** do `WEBHOOK_SECRET` no `.env` do backend.

```yaml
      - name: Avisar a plataforma para fazer o deploy
        env:
          WEBHOOK_SECRET: ${{ secrets.PLATFORM_WEBHOOK_SECRET }}
          PLATFORM_URL: ${{ vars.PLATFORM_URL }}   # ex.: https://api.deploy.terabits.com.br
          IMAGE: ghcr.io/${{ github.repository }}:${{ github.sha }}
        run: |
          IMAGE=$(echo "$IMAGE" | tr '[:upper:]' '[:lower:]')
          BODY=$(printf '{"repository":"%s","branch":"%s","imageTag":"%s"}' \
            "${{ github.repository }}" "${{ github.ref_name }}" "$IMAGE")
          SIG="sha256=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" | sed 's/^.* //')"
          curl --fail-with-body -sS -X POST "$PLATFORM_URL/webhooks/github" \
            -H "Content-Type: application/json" \
            -H "X-Hub-Signature-256: $SIG" \
            --data-raw "$BODY"
```

Detalhes que importam:
- Gere o segredo em **hex** (`openssl rand -hex 32`). Segredos em base64 podem ter `/`, `+` e `=`, e no Git Bash do Windows um valor começando com `/` é tratado como caminho de arquivo e muda sem avisar: a assinatura sai errada e dá 401.
- A assinatura é calculada sobre os **bytes exatos** enviados. Use `--data-raw "$BODY"` com a mesma string que foi assinada.
- A imagem do GHCR precisa estar em **minúsculas**, por isso o `tr`.
- Se os testes ou o build falharem, esse passo nem roda, e a versão quebrada não vai para o ar (regra de negócio do guia).

### Testando o webhook localmente

```bash
SECRET=<o WEBHOOK_SECRET do seu .env>
BODY='{"repository":"terabits/minha-api","branch":"main","imageTag":"ghcr.io/terabits/minha-api:v1"}'
SIG="sha256=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$SECRET" | sed 's/^.* //')"
curl -X POST http://localhost:3000/webhooks/github -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: $SIG" --data-raw "$BODY"
```

> No runtime simulado, uma imagem com tag `:fail` simula um deploy que quebra. É útil para testar o rollback no painel.

---

## 2. `ContainerRuntime`: onde o deploy de verdade acontece

O backend decide **o que** publicar. Quem sabe **como** colocar o container no ar é uma classe que segue o contrato de [src/deployments/runtime/container-runtime.ts](../src/deployments/runtime/container-runtime.ts):

```ts
export abstract class ContainerRuntime {
  // Sobe ou substitui o container da app com a imagem. Lança erro se falhar (o deploy vira FAILED).
  abstract deploy(app: Application, imageTag: string, env: Record<string, string>): Promise<void>;
  // Últimas N linhas de log do container.
  abstract logs(app: Application, lines: number): Promise<string[]>;
}
```

Hoje quem cumpre esse contrato é o `SimulatedContainerRuntime`, que não sobe nada e só escreve linhas de log falsas.

Para o deploy real, criem por exemplo um `DockerContainerRuntime`, usando a API do Docker (`dockerode`) ou o cliente do Kubernetes/K3s. Depois troquem o vínculo em [src/deployments/deployments.module.ts](../src/deployments/deployments.module.ts):

```ts
{ provide: ContainerRuntime, useClass: DockerContainerRuntime },
```

### O que a implementação recebe

| Dado | Uso sugerido |
|---|---|
| `app.name` | Nome do container ou deployment (é único, minúsculo, com hífens) |
| `app.port` | Porta interna do container (para o Traefik) |
| `app.domain` | Host da regra do Traefik (HTTPS automático). Pode ser `null`. |
| `imageTag` | Imagem completa no GHCR, com a tag do commit |
| `env` | Variáveis **já descriptografadas**: passar ao container (ou como Secret do K3s). **Nunca escrever em log.** |

### Rollback

Vocês não precisam fazer nada especial: o rollback chama o mesmo `deploy()` passando a **imagem antiga**. Por isso as tags no GHCR precisam ser imutáveis (o SHA do commit) e não podem ser apagadas.

---

## 3. Rodando o próprio backend na VPS

- Health check: `GET /health` responde `200 {"status":"ok"}`.
- Porta: a variável `PORT` (padrão 3000). A API escuta em `0.0.0.0`.
- Build: `npm ci && npm run build` e depois `node dist/main.js`.
- As variáveis obrigatórias estão listadas no `.env.example`. Em produção, gerem valores aleatórios e guardem como secrets, nunca no repositório.
