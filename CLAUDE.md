# AWS Lab Quest

Responda e escreva documentação em pt-BR. Consulte [AGENTS.md](AGENTS.md) para os guias por serviço, [CONTRIBUTING.md](CONTRIBUTING.md) para o setup e as regras de revisão e [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) para as integrações.

## Produto

O AWS Lab Quest ajuda a estudar para certificações AWS com questões, XP, níveis, conquistas e ranking. Lab gera quests temáticas, Knowledge Check concentra questões por assunto e Simulado oferece prova cronometrada com revisão. Arena e Trilhas reaproveitam a mecânica de perguntas. A tela `/avaliar` recebe avaliações, moderadas em `/admin/reviews`, e a API em `/api/public/landing` fornece dados à landing independente.

## Comandos

Instale com `bun install --frozen-lockfile` na raiz e depois em `awlq-landing/`. Siga o [setup local](CONTRIBUTING.md#ambiente-local) para variáveis, Postgres, Redis e seed.

| Pasta           | Desenvolvimento | Verificação                                                                                          |
| --------------- | --------------- | ---------------------------------------------------------------------------------------------------- |
| `awlq-app/`     | `bun run dev`   | `bun run lint`, `bun run --bun tsc --noEmit`, `bun run test`, `bun run build`                        |
| `awlq-worker/`  | `bun run dev`   | `bun run --bun tsc --noEmit`, `bun run test`, `bun run build`                                        |
| `awlq-landing/` | `bun run dev`   | `bun run --bun tsc --noEmit`, `bun test scripts/landing.test.ts`, `bun run build`, `bun run preview` |

Rode `bun run db:generate` no app ou `bun run prisma:generate` no worker após mudanças no [schema Prisma](packages/db/prisma/schema.prisma). Ambos escrevem em `packages/db/generated/client/`. Crie migrations pelo app com `bun run db:migrate` contra o banco local. Consulte [Deploy com Docker](README.md#deploy-com-docker) para o Compose.

## App

- `src/app/` contém as páginas, handlers e composição do App Router. Separe a lógica de domínio em `src/features/<domínio>/` e mantenha o acesso da interface às APIs nos módulos `services/`.
- `src/lib/` centraliza Prisma, Better Auth, Redis, o cliente de IA e o acesso ao Storage. `src/proxy.ts` faz os redirecionamentos e o controle de entrada por sessão.
- O cadastro nasce como `pending`. O acesso pode ser aprovado em `/admin/users` ou pela configuração `auto_approve_users`. Use os helpers de autorização apropriados nos handlers, como `requireAdmin()` para rotas administrativas.
- Reaproveite os componentes de questão e revisão de Simulado nos outros modos, bem como as interações de foco e revelação de respostas.
- A landing pública é o `awlq-landing/`, servido na raiz pelo proxy. A rota `/` do app só redireciona para `/home`.

## Worker e pipelines

- O app grava `WorkerTrigger` para o poller ou envia jobs diretamente ao BullMQ. Mantenha os tipos de payload em `src/queues/`, a lógica em `src/services/` e o agendamento em `src/cron/`.
- A ingestão de PDFs passa por Supabase Storage, `AdminUploadedFile` e `AdminIngestionJob`. A geração extrai questões e as persiste com deduplicação por `usageHash`. Preserve idempotência e concorrência limitada.
- O histórico de estudo alimenta a análise de lacunas, que aciona a geração ponderada pelo blueprint. As métricas de desempenho ajudam a revisão de qualidade a atualizar o banco de questões.
- App e worker resolvem credenciais e modelos de OpenRouter a partir da configuração do sistema e de variáveis locais. O worker tem seu próprio controle de taxa. A chave de IA pode ser configurada no painel.

## Design e testes

O app usa estética de RPG em pixel art, com Press Start 2P para controles e Nunito Sans para leitura. Reuse `PixelCard` e `PixelButton`, os tokens `--pixel-*` em `globals.css` e os componentes Radix/shadcn existentes. A landing tem estilos e animações próprios.

O app está migrando para a cidade na nuvem descrita em [DESIGN.md](DESIGN.md). As telas de autenticação, o loading e o cursor já usam as peças de `src/components/town/`, com tokens na classe `.town`. Nas telas migradas, use essas peças no lugar de `PixelCard` e `PixelButton`. Guarde as artes do app em `awlq-app/public/town/`: em produção o proxy entrega `/art/`, `/brand/`, `/fonts/`, `/cursor/` e `/assets/` para a landing.

Os testes unitários e de integração do app e do worker vivem em `src/__tests__/` e usam Vitest. Para handlers de API, siga os testes de rota que isolam Prisma e autorização com mocks. O app também tem testes de navegação com Playwright, executados com `bun run test:e2e`.
