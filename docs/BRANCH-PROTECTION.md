# Proteção da branch main

Em **Settings → Rules → Rulesets**, edite a regra que aponta para `main` e habilite **Require status checks to pass**. Se o repositório usa branch protection clássica, vá a **Settings → Branches**, edite a regra de `main` e habilite **Require status checks to pass before merging**. Selecione **GitHub Actions** como origem quando a UI oferecer a opção.

Os checks só aparecem no seletor depois de rodarem pelo menos uma vez. Abra um PR de teste para `main` com os novos workflows e use os nomes exibidos na aba **Checks**. O GitHub requer uma execução recente para disponibilizar o check na configuração.

| Workflow  | Checks recomendados como obrigatórios                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint      | `lint-app`, `lint-landing`                                                                                                                                                |
| Typecheck | `typecheck-app`, `typecheck-worker`, `typecheck-landing`                                                                                                                  |
| Test      | `test-app`, `test-worker`, `test-landing`                                                                                                                                 |
| Format    | `format-check`                                                                                                                                                            |
| Build     | `build-app`, `build-worker`, `build-landing`, `docker-build`                                                                                                              |
| Quality   | `audit`, `secret-scan`, `dependency-review`, `pr-title`                                                                                                                   |
| CodeQL    | `codeql` (job). Se a UI apresentar o check da análise como `CodeQL / Analyze` ou `Analyze`, selecione a execução de JavaScript/TypeScript conforme o nome mostrado no PR. |

Ative **Dependency graph** para `dependency-review` e confirme a disponibilidade de CodeQL antes de torná-los obrigatórios. Exija PR com pelo menos uma aprovação, revisão de CODEOWNERS, resolução de conversas e branch atualizada com `main`. Bloqueie force-push e use squash merge. Restrinja bypass a mantenedores autorizados. Se o CODEOWNER for o autor do PR, a aprovação obrigatória exige outro responsável com permissão de revisão.

Evite `paths` e `paths-ignore` no gatilho dos workflows obrigatórios. Se um filtro impedir a execução do workflow, o GitHub pode manter o check pendente. Para otimizar, mantenha o job rodando e aplique o filtro às etapas internas.

O workflow **Deploy** publica no Docker Hub após push em `main` ou execução manual a partir de `main`. A proteção da branch é a barreira de qualidade antes da publicação. Dependências `needs` conectam jobs do mesmo workflow. Proteja também o ambiente `production` e mantenha nele as credenciais `DOCKERHUB_USERNAME` e `DOCKERHUB_TOKEN`. As imagens publicadas são `wallacestm/awslq`, `wallacestm/awslq-worker` e `wallacestm/awslq-landing`, com tags `latest` e SHA do commit.

Referência: [regras de rulesets do GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).
