# Orientações para awlq-landing

O site público usa React, TypeScript, Vite, GSAP e Nginx. Execute `bun install --frozen-lockfile` nesta pasta para instalar pelo lockfile da landing. Use `bun run dev` para desenvolvimento, `bun run build` para validar tipos e gerar `dist/` `bun test scripts/landing.test.ts` para testar o contrato público e `bun run preview` para visualizar o build.

- Organize seções em `src/sections/`, componentes em `src/components/`, acesso à API em `src/services/` e arquivos estáticos em `public/`.
- Os dados públicos vêm de `/api/public/landing`. O proxy em `vite.config.ts` encaminha para o app local, e `nginx.conf` faz o encaminhamento no Docker. Consulte [.env.example](.env.example) para configurar as origens.
- As variáveis `VITE_*` consumidas pela interface são públicas. Preserve a interface em estados de carregamento e falha, a navegação por teclado e a redução de movimento nas animações.
- Consulte a [arquitetura](../docs/ARCHITECTURE.md) e o [guia de contribuição](../CONTRIBUTING.md) antes de mudar a integração com o app.
