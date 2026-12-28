# Branches e CI

## Fluxo (GitHub Flow)
`main` é a única branch permanente e só recebe código por Pull Request.

```bash
git switch main && git pull
git switch -c feat/nome-da-tarefa
# commits
git push -u origin feat/nome-da-tarefa   # depois abra o PR
```

- Branch: `feat|fix|chore|docs|refactor|test|ci|hotfix` + `/descricao-curta` (minúsculas, sem acento).
- Título do PR: `feat(backend): descrição`. No squash, ele vira o commit da `main`.
- Hotfix segue o mesmo fluxo, com `hotfix/`.

## Configuração no GitHub (uma vez, por um admin)
1. Settings → Rules → Rulesets → New ruleset → Import a ruleset: `.github/rulesets/main.json`.
2. Settings → General → Pull Requests: apenas *Squash merging*, usando o título do PR, e *Automatically delete head branches*.
3. Settings → Advanced Security: ativar Dependabot alerts e, se disponível, Secret scanning com Push protection.

Em repositório privado no plano Free, o GitHub não aplica o ruleset.

## Etapas do pipeline
1. Padrão de branch e PR
2. Segurança: arquivos sensíveis, Gitleaks, `npm audit`, revisão de dependências (repo público)
3. Backend: lint, build, testes unitários e e2e
4. Frontend: lint, testes (se houver) e build
5. Docker Compose: validação e build
6. `CI OK`: consolida o resultado
7. Publicar no GHCR: somente em push na `main`, envia as imagens do backend e do frontend (`latest` e SHA do commit)