# Orientações para awlq-worker

O worker usa TypeScript ESM, BullMQ, Redis, Prisma e Pino. Consulte o [guia de contribuição](../CONTRIBUTING.md) para instalar os workspaces e preparar Postgres e Redis.

- Execute nesta pasta `bun run prisma:generate`, `bun run dev`, `bun run --bun tsc --noEmit`, `bun run test` e `bun run build`. A imagem Docker usa um bundle Bun. O script `bun run start` aponta para o `dist/index.js` compilado.
- Mantenha payloads em `src/queues/`, processadores em `src/workers/`, regras de negócio em `src/services/` e agendamentos em `src/cron/`. Preserve as extensões `.js` nos imports relativos ESM.
- Preserve idempotência sob retries, concorrência limitada e compatibilidade dos payloads com o app. Reutilize o pipeline de ingestão em `src/shared/`.
- `DATABASE_URL` e `REDIS_URL` são validados na inicialização. O client gerado vem do [schema Prisma compartilhado](../packages/db/prisma/schema.prisma). Use os mocks de `src/__tests__/` para isolar filas e serviços externos.
