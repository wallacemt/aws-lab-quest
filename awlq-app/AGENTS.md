# Orientações para awlq-app

Leia o [AGENTS.md da raiz](../AGENTS.md) e o [guia de contribuição](../CONTRIBUTING.md). Este serviço usa Next.js App Router, React, TypeScript, Better Auth e Prisma.

- Mantenha páginas e handlers em `src/app/`, regras de domínio em `src/features/<domínio>/` e chamadas da interface às APIs em `services/`. Reaproveite os componentes de `src/components/`.
- Preserve autenticação e autorização ao editar rotas. Use os helpers de `src/lib/` e consulte os testes de rotas em `src/__tests__/`.
- Gere o client com `bun run db:generate`. Use `bun run dev`, `bun run lint`, `bun run --bun tsc --noEmit` e `bun run test` a partir desta pasta.
- A landing pública é o `awlq-landing/` (o `/` do app redireciona para `/home`); o app expõe `/api/public/landing` para o site independente. Ao alterar a API pública, revise o consumidor.
- Escreva a interface em pt-BR e use identificadores em inglês.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
