# Arquitetura

O Compose declara três serviços da aplicação. PostgreSQL com pgvector e Redis são dependências de infraestrutura externas ao Compose principal.

| Serviço            | Implementação                                          | Responsabilidade                                                                       |
| ------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `rt-awslq-app`     | [awlq-app](../awlq-app/) · Next.js                     | Páginas de estudo e administração, autenticação e APIs.                                 |
| `rt-awslq-worker`  | [awlq-worker](../awlq-worker/) · BullMQ e TypeScript   | Ingestão e geração de conteúdo, métricas, jobs agendados e e-mails.                    |
| `rt-awslq-landing` | [awlq-landing](../awlq-landing/) · React, Vite e Nginx | Site público distribuído separadamente.                                                |

O app agenda trabalho pelo Redis (filas BullMQ) ou grava uma solicitação na tabela `WorkerTrigger`, que o worker consulta. O worker registra resultados no PostgreSQL, compartilhado pelo app e pelo worker via [schema Prisma](../packages/db/prisma/schema.prisma).

A landing independente solicita os dados públicos em `GET /api/public/landing`. Em desenvolvimento, o Vite encaminha essa rota para o app. O Nginx da imagem faz o proxy para `rt-awslq-app:3000` no Compose. Os links de navegação usam a origem do app configurada em `VITE_APP_URL`.

Consulte o [Blueprint](BLUEPRINT.md) para a visão de produto e o [guia de contribuição](../CONTRIBUTING.md) para o setup e a validação local.
