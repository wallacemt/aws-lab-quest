# Orientações para agentes

Leia [CONTRIBUTING.md](CONTRIBUTING.md) para setup com Bun, convenções, migrations e revisão, e [CLAUDE.md](CLAUDE.md) para detalhes de implementação. O [mapa de arquitetura](docs/ARCHITECTURE.md) descreve o fluxo entre os serviços.

- [awlq-app](awlq-app/AGENTS.md) é o app Next.js, com páginas, APIs e autenticação.
- [awlq-worker](awlq-worker/AGENTS.md) processa jobs BullMQ.
- [awlq-landing](awlq-landing/AGENTS.md) é o site público React + Vite, com lockfile independente.
- [packages/db](packages/db/) contém o schema Prisma, as migrations e o client compartilhado.

Escreva documentação e conteúdo de interface em pt-BR e identificadores em inglês. Trabalhe em branch de contribuição, com PR para `main`. Consulte [SECURITY.md](SECURITY.md) para reportar vulnerabilidades em privado e o [guia de proteção de branch](docs/BRANCH-PROTECTION.md) para conferir os checks do PR.
