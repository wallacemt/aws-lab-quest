## Mudança

Descreva o problema, o que mudou e o impacto. Vincule a issue, quando houver, e inclua capturas para mudanças visuais.

## Validação

- [ ] App (`awlq-app/`): `bun run db:generate`, `bun run lint`, `bun run --bun tsc --noEmit`, `bun run test` e `bun run build` (`lint-app`, `typecheck-app`, `test-app`, `build-app`).
- [ ] Worker (`awlq-worker/`): `bun run prisma:generate`, `bun run --bun tsc --noEmit`, `bun run test` e `bun run build` (`typecheck-worker`, `test-worker`, `build-worker`).
- [ ] Landing, se afetada (`awlq-landing/`): `bun run --bun tsc --noEmit`, `bun test scripts/landing.test.ts` e `bun run build` (`typecheck-landing`, `test-landing`, `build-landing`).
- [ ] Arquivos alterados: `bun run format:check <arquivos>` na raiz (`format-check`).
- [ ] Dependências: `bun audit --audit-level=high --ignore GHSA-vfj7-8cjw-p6xm` nas pastas afetadas (`audit`).
- [ ] Título em Conventional Commits (`pr-title`) e migration revisada se o schema mudou.

Registre os resultados e indique as validações que ficaram a cargo do CI. Consulte o [guia de contribuição](https://github.com/wallacemt/aws-lab-quest/blob/main/CONTRIBUTING.md) e a [lista de checks](https://github.com/wallacemt/aws-lab-quest/blob/main/docs/BRANCH-PROTECTION.md) para `docker-build`, `secret-scan`, `dependency-review` e `codeql`.

A meta de primeira resposta é de até 1 semana, sem garantia de prazo.
