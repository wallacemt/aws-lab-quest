# AWS Lab Quest

<div align="center">

<img src="./awlq-app/public/logo.png" alt="Logo do AWS Lab Quest" width="280" />

**Plataforma de preparação para certificações AWS com gamificação, modos de estudo adaptativos e pipeline de conteúdo com IA.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-blue?logo=typescript)](https://typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma)](https://prisma.io)
[![BullMQ](https://img.shields.io/badge/BullMQ-5-red)](https://bullmq.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-green)](LICENSE)

</div>

---

## Sumário

- [Visão geral](#visão-geral)
- [Principais diferenciais](#principais-diferenciais)
- [Modos de estudo](#modos-de-estudo)
- [Arquitetura](#arquitetura)
- [Ciclo de conteúdo autoalimentado](#ciclo-de-conteúdo-autoalimentado)
- [Stack](#stack)
- [Pré-requisitos](#pré-requisitos)
- [Configuração local](#configuração-local)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Autenticação e controle de acesso](#autenticação-e-controle-de-acesso)
- [MCP e auditoria](#mcp-e-auditoria)
- [Testes](#testes)
- [Deploy com Docker](#deploy-com-docker)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Fluxos principais](#fluxos-principais)
- [Documentação técnica](#documentação-técnica)
- [Primeiros passos para contribuir](#primeiros-passos-para-contribuir)
- [Licença](#licença)

---

## Visão geral

O **AWS Lab Quest** é uma aplicação web em português para preparação de certificações AWS. A experiência combina prática contínua de questões com elementos de RPG: o aluno ganha XP, sobe de nível, desbloqueia conquistas e evolui com base no próprio desempenho.

A plataforma atende diferentes ritmos de estudo, de revisões rápidas a simulados completos, com geração e manutenção contínua de conteúdo por IA.

---

## Principais diferenciais

- **Gamificação completa**: XP por dificuldade (`XpWeightConfig`), níveis, badges e 12 conquistas automáticas.
- **Pipeline de questões com IA**: ingestão de materiais (Exam Guides e PDFs), deduplicação por `usageHash`, avaliação e regeneração contínua.
- **Mentor IA (determinístico)**: recomendações priorizadas por histórico, sem chamadas de IA em tempo real.
- **Biblioteca contextual**: materiais complementares (PDF, imagem, markdown e slides) sugeridos por tema e lacunas.
- **Leaderboard em tempo real**: ranking atualizado via Supabase Realtime.
- **Progressão em modos especializados**: Arena (boss battles), Trilhas (jornadas guiadas) e Simulado (prova formal com revisão).

---

## Modos de estudo

Os três modos-base seguem uma progressão de formalidade. Arena e Trilhas reaproveitam a mesma mecânica de pergunta/revelação do Simulado.

| Modo                     | Descrição                                                                                 |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| **Lab**                  | Quests temáticas geradas por IA com contexto personalizado (ex.: música, games, esporte). |
| **KC (Knowledge Check)** | Bateria de questões por serviço/tópico para revisão pontual.                              |
| **Simulado**             | Prova completa com timer, marcação de questões, revisão pré-envio e score final.          |
| **Arena**                | Batalhas contra bosses temáticos: cada acerto causa dano no boss.                         |
| **Trilhas**              | Trilhas guiadas por tópico, com estágios e progressão por desbloqueio.                    |

---

## Arquitetura

```text
┌─────────────────────────────────┐     ┌──────────────────────┐
│          awlq-app               │     │     awlq-worker      │
│        (Next.js 16)             │     │  (BullMQ + Node.js)  │
│                                 │     │                      │
│  App Router ─ API Routes        │     │  source-fetch        │
│  Zustand ─ Framer Motion        │     │  question-generation │
│  Better Auth ─ Prisma           │     │  feedback-analysis   │
│  Supabase Realtime              │◄────│  performance-compute │
│                                 │     │  quality-review      │
└────────────┬────────────────────┘     │  email-send          │
             │                          └──────────┬───────────┘
             ▼                                     ▼
      ┌──────────────┐               ┌─────────────────────────┐
      │  PostgreSQL  │               │  Redis (BullMQ queues)  │
      └──────────────┘               └─────────────────────────┘
             │
      ┌──────┴──────┐
      │  Supabase   │  ← Storage (avatars, badges) + Realtime
      └─────────────┘
```

- **`awlq-app`**: frontend, páginas, rotas de API e autenticação (operações síncronas).
- **`awlq-worker`**: processamento em background (operações assíncronas e mais custosas).
- **`awlq-landing`**: site público independente, com React, Vite e Nginx, que consome `/api/public/landing`.
- **Banco compartilhado**: ambos usam o mesmo schema Prisma em `packages/db/prisma/schema.prisma`.
- **Acionamento do worker**:
  - via tabela `WorkerTrigger` (poll a cada 30s por `trigger-poller.ts`);
  - via push direto em filas BullMQ.

---

Veja o [mapa dos serviços e do fluxo de dados](docs/ARCHITECTURE.md).

## Ciclo de conteúdo autoalimentado

Mecanismo central do produto para manter o banco de questões atualizado e calibrado.

```text
StudySessionHistory (respostas do usuário)
  → feedback-analysis.worker    (marca áreas fracas, correctRate < 60%)
  → question-generation.worker  (prompt OpenRouter ponderado por ExamBlueprintDomain)
  → performance-compute.worker  (correctRate, índice de discriminação)
  → quality-review.worker       (IA aposenta ou reescreve questões de baixa qualidade)
  → de volta ao pool de estudo

source-fetch.worker (em paralelo): baixa Exam Guides da AWS → extrai domínios do blueprint
```

Cada worker possui concorrência limitada (`concurrency: 1` para jobs que usam IA). Jobs são idempotentes quando possível; colisão de `usageHash` é o único caso aceitável de no-op silencioso.

---

## Stack

### awlq-app (Frontend + API)

| Camada             | Tecnologia                             |
| ------------------ | -------------------------------------- |
| Framework          | Next.js 16 (App Router) + React 19     |
| Linguagem          | TypeScript 5                           |
| Estilo             | Tailwind CSS 4 + Radix UI              |
| Auth               | Better Auth 1.7 (email/senha, sessões) |
| ORM                | Prisma 7 + PostgreSQL                  |
| Storage & Realtime | Supabase                               |
| AI                 | OpenRouter API                         |
| Estado             | Zustand 5                              |
| Animações          | Framer Motion 12                       |
| Email              | Resend (HTTP API)                      |

### awlq-worker (Background Jobs)

| Camada  | Tecnologia                  |
| ------- | --------------------------- |
| Filas   | BullMQ 5 + IORedis          |
| ORM     | Prisma 7 (DB compartilhado) |
| AI      | OpenRouter API              |
| Logs    | Pino 9                      |
| Runtime | Node.js 22 / Bun            |

---

### awlq-landing (site público)

React 19, Vite 8, TypeScript 7, GSAP e Nginx na imagem Docker.

---

## Pré-requisitos

- Bun 1.4.0 e uma versão atualizada do Node.js 22.
- Docker com Compose v2 para executar Postgres com pgvector e Redis localmente ou testar a stack em containers.
- Contas de integração conforme a funcionalidade que você pretende usar.

## Configuração local

Clone o repositório e siga o [setup do guia de contribuição](CONTRIBUTING.md#ambiente-local) para instalar as dependências com `bun install --frozen-lockfile`, preparar o banco e iniciar os serviços. Os comandos de migrations e seed ficam em `awlq-app/`. A landing é instalada separadamente em `awlq-landing/`.

## Variáveis de ambiente

Use o [exemplo da raiz](.env.example) para o Compose e copie a configuração para `awlq-app/.env` e `awlq-worker/.env` quando executar os processos no host.

| Variável                                                         | Uso                                                                                                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                   | PostgreSQL do app e do worker. No setup local, use o banco que o override cria.                                                             |
| `REDIS_URL`                                                      | Redis do worker e das funções do app que usam Redis.                                                                                        |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_URL`               | Segredo de autenticação com pelo menos 32 caracteres e URLs públicas do app.                                                                |
| `ENCRYPTION_KEY`                                                 | Chave hexadecimal de 32 bytes para os segredos criptografados no banco.                                                                     |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`                    | Conta de admin local, criada pelo seed quando e-mail e senha estão definidos.                                                               |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` | Storage e Realtime. A service role deve ficar no servidor. Use os valores fictícios do exemplo para desenvolvimento sem Storage e Realtime. |
| `OPENROUTER_API_KEY`, `AI_MODEL`                                 | Geração por IA. O admin também pode configurar a chave pelo painel.                                                                         |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`                            | Envio de e-mails. Configure um remetente verificado no Resend.                                                                              |
| `POLLINATIONS_API_KEY`                                           | Geração de imagens de badges e conquistas.                                                                                                  |
| `LANDING_ORIGIN`                                                 | Origem autorizada pelo app para chamadas diretas da landing em outra origem.                                                                |
| `NEXT_PUBLIC_UMAMI_*`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`          | Configuração pública incorporada no build. Configure `TURNSTILE_SECRET_KEY` no servidor para habilitar a verificação.                       |
| `LANDING_APP_URL`                                                | Argumento de build do Compose para `VITE_APP_URL`, a origem pública dos links ao app.                                                       |

O [exemplo da landing](awlq-landing/.env.example) descreve as opções `VITE_*`, incluindo o alvo do proxy de dev. No navegador, as variáveis `VITE_*` usadas pela aplicação são públicas.

---

## Autenticação e controle de acesso

A autenticação usa Better Auth 1.7 (email/senha), com configuração em `lib/auth.ts` e helpers de cliente em `lib/auth-client.ts`.

- Novos usuários entram como `accessStatus: pending`.
- A aprovação acontece em `/admin/users` (ou via `SystemConfig.auto_approve_users`).
- Rotas `api/admin/*` usam `requireAdmin(request)` e validam sessão **e** `role === "admin"`.

---

## MCP e auditoria

O servidor MCP (`POST /api/mcp`) permite que agentes de IA operem recursos do painel administrativo por meio de tools, com permissões por escopo e registro de auditoria. Tokens são criados e gerenciados em `/admin/integracoes`, onde também é possível consultar o catálogo de tools disponíveis.

Os tokens têm validade configurável (1, 7, 30 ou 90 dias) e escopos por domínio (`users`, `questions`, `ingestion`, `simulados`, `gamification`, `content`, `email`, `ops` e `metrics`), com permissões de leitura e escrita; `metrics` é somente leitura. Tools são classificadas como `read`, `write` ou `danger`. Ações irreversíveis exigem o escopo global `danger`, concedido explicitamente.

Chamadas de tools que alteram dados são registradas em `/admin/logs`. O painel também registra ações mutantes feitas por administradores nas rotas admin. Os eventos de auditoria são retidos por 180 dias e expurgados automaticamente. Dados pessoais nas respostas e nos argumentos registrados são mascarados automaticamente: emails são parcialmente ofuscados, nomes são reduzidos a iniciais e IPs, telefones, CPFs e datas de nascimento são redigidos como `[redacted]`.

A flag `mcp_enabled`, editável em `/admin/integracoes`, permite desabilitar globalmente o servidor sem remover os tokens. A ingestão de PDF por URL também é limitada pela allowlist de domínios `pdf_url_allowlist`.

---

## Testes

Depois de instalar as dependências e gerar o client Prisma, execute:

```bash
(cd awlq-app && bun run lint && bun run test && bun run --bun tsc --noEmit)
(cd awlq-worker && bun run test && bun run --bun tsc --noEmit)
(cd awlq-landing && bun run --bun tsc --noEmit && bun test scripts/landing.test.ts)
```

O app também tem `bun run test:e2e` com Playwright. Consulte o [guia de contribuição](CONTRIBUTING.md#validações-antes-do-pr) para a lista de comandos dos checks e os builds.

## Deploy com Docker

O [Compose principal](docker-compose.yml) usa a rede externa `rt-network` e espera Postgres e Redis já disponíveis. Configure as URLs de conexão alcançáveis pelos containers, habilite `vector` (pgvector) e `pg_trgm` no PostgreSQL, aplique as migrations e disponibilize o app (porta 3000) e a landing (porta 80) pelo seu proxy. O worker executa em background. Os serviços são `rt-awslq-app`, `rt-awslq-worker` e `rt-awslq-landing`.

Para testar todos os serviços na máquina local, prepare o banco e rode o seed conforme o [setup](CONTRIBUTING.md#ambiente-local). Depois, feche os servidores de dev do app e da landing para liberar as portas e execute:

```bash
docker compose -f docker-compose.yml -f docs/examples/compose.local.yml up -d --build
docker compose -f docker-compose.yml -f docs/examples/compose.local.yml logs -f
```

O app fica em `http://localhost:3000` e a landing em `http://localhost:5173`. Use os mesmos dois arquivos com `docker compose … down` para parar o ambiente. O workflow [Deploy](.github/workflows/deploy.yml) publica as três imagens no Docker Hub.

---

## Estrutura do projeto

```text
aws-lab-quest/
├── awlq-app/               # Next.js app (frontend + API)
│   └── src/
│       ├── app/            # App Router: páginas e API routes
│       ├── components/     # Componentes reutilizáveis (ui/, layout/)
│       ├── features/       # Domínios com components/hooks/screens/services
│       ├── hooks/          # Custom hooks React
│       ├── lib/            # Singletons: auth, prisma, ai, storage, redis, levels, achievements
│       └── stores/         # Zustand stores
│
├── awlq-worker/            # Worker BullMQ (background)
│   └── src/
│       ├── workers/        # Processadores por fila (source-fetch, question-generation, ...)
│       ├── services/       # Lógica de negócio desacoplada da fila
│       ├── shared/         # Compartilhado com o app (buildUsageHash, validateQuestion, persistQuestion)
│       ├── cron/           # Jobs recorrentes (ScheduledJob)
│       └── queues/         # Filas BullMQ + tipos de payload
│
├── awlq-landing/           # React + Vite: site público independente
├── packages/db/            # Schema Prisma, migrations e client compartilhado
├── docs/                   # Documentação técnica complementar
├── docker-compose.yml
└── .env.example
```

Convenção no app: `src/app/` permanece fino (roteamento + data fetch no servidor) e a lógica de domínio fica em `src/features/<domínio>/`.

---

## Fluxos principais

### Exam Guide e Simulado

1. Admin envia o guia oficial em **`/admin/upload`** (tipo: Exam Guide).
2. O sistema extrai blueprint de domínios e pesos automaticamente.
3. Sem Exam Guide, o endpoint de questões retorna erro de bloqueio.
4. Admin envia PDF de simulado para ingestão de questões.

### Pipeline de questões via IA

```text
PDF/Markdown → Extração → Segmentação de blocos → OpenRouter API
→ Validação (schema, mínimo de opções) → Deduplicação (usageHash)
→ Persistência no banco
```

O worker também gera variantes mais difíceis de questões já respondidas para reduzir repetição em simulados futuros.

### Conquistas

As conquistas são desbloqueadas automaticamente ao salvar histórico de Lab/KC/Simulado.
A galeria em `/achievements` mostra progresso, status de unlock e link público de compartilhamento.

---

## Documentação técnica

- [Arquitetura](docs/ARCHITECTURE.md)
- [Blueprint do projeto](docs/BLUEPRINT.md)
- [Resend e importação de questões](docs/resend-and-question-import.md)
- [Proteção da branch main](docs/BRANCH-PROTECTION.md)

## Primeiros passos para contribuir

1. Leia o [guia de contribuição](CONTRIBUTING.md) e o [Código de Conduta](CODE_OF_CONDUCT.md).
2. Procure uma [good first issue](https://github.com/wallacemt/aws-lab-quest/labels/good%20first%20issue) ou abra um formulário de issue.
3. Prepare o ambiente, rode os checks e envie um PR para `main`.

Para reportar vulnerabilidades, siga a [política de segurança](SECURITY.md).

---

## Licença

MIT © [AWS Lab Quest Contributors](LICENSE)
