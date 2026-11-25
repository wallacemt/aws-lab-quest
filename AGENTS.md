# AGENTS.md

This repo already documents itself fully in `CLAUDE.md` (stack, package manager, folder layout,
dev/build/test/lint commands, architecture, design system, conventions and known pitfalls). Read
that file first — this one exists only so non-Claude agents pick it up automatically.

Quick orientation:

- **Package manager**: `bun` preferred (fallback `npm`, as documented in `CLAUDE.md`).
- **Monorepo**: `awlq-app` (Next.js, sync) + `awlq-worker` (BullMQ, async) + `packages/` (shared, incl. `packages/db` Prisma schema).
- **Architecture docs for ongoing work**: `docs/blueprints/` (e.g. `The-Blueprint-002.md` for the
  Simulado/Revisão epic). Each epic/feature is tracked as a GitHub issue with `[EPIC]` title and
  sub-issue phases (F0, F1, ...); phases tagged `[VINCI]` require a Vinci design dossier attached
  before implementation — never trigger Vinci automatically, only on explicit request.
- **Workflow**: feature branches + PR against `main`, never commit directly to `main`.

For everything else (commands, architecture diagrams, design tokens, testing conventions), see
`CLAUDE.md` in this same directory.
