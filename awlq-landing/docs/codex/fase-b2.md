IMPORTANTE: este é um run não interativo, ninguém responde perguntas. As alterações já presentes em src/styles.css, Journey.tsx, Activities.tsx, Hero.tsx, i18n/* etc. são das Fases A e A-fix (feitas por você mesmo e validadas). CONTINUE SOBRE elas: preserve tudo o que existe, edite apenas o necessário e não reverta nada. Ignore alterações fora de awlq-landing/. Não pare para perguntar; execute a tarefa até o fim.

# Fase B2 — quest log e HUDs

Leia antes: `docs/codex/fase-a.md`, `public/art/v7/GUIA-DE-ARTE.md`, `public/art/v7/atlas.json`, `public/art/v7/nine-slice.json`, `src/story/Journey.tsx`, `src/sections/Activities.tsx`, `src/sections/Features.tsx`, `src/sections/Collections.tsx`, `src/sections/Stats.tsx`, `src/styles.css`, `src/i18n/*.ts`. Sem commit/push, sem editar imagens, bun, pt-BR. Direção: pixel art 8-bit retrô, `image-rendering: pixelated`, contornos duros, sem blur nem sombra difusa. Não rode preview/Playwright (eu valido). Sem dependências novas; não copie componentes Tailwind do 8bitcn/Magic UI, apenas a ideia visual (barras segmentadas, quest log, HUD).

## Tarefas
2. **Quest log dos recursos.** Em Estudo/Revisão/Mentor, mostre os 3 passos como lista de missões ("Missão 1/3…") com ícone de pergaminho/check/cadeado do atlas, a missão ativa destacada conforme o scroll (IntersectionObserver existente em `src/hooks/useInView.ts`) e uma barra de progresso segmentada no estilo HUD (blocos, sem arredondar). Desktop: coluna do quest log sticky ao lado da demo; mobile: lista simples acima da demo (sem sticky).
3. **HUDs.** Troque barras/placas genéricas por barras segmentadas de pixel (XP, vida do boss na Arena, progresso de certificação) via CSS puro (blocos com `repeating-linear-gradient` ou flex de divs), cores do tema (lilás/dourado/azul), sem sombra difusa.
5. **i18n** completo em pt-BR, en, es para todo texto novo. Nada hardcoded.
6. **Responsividade/perf.** Cada bloco novo cabe e fica legível em 375x667, 768x1024, 1365x652, 1920x1080; sem overflow horizontal; imagens abaixo da dobra `loading="lazy"`, `width`/`height`, `.webp` (e `@2x` com `srcset` em ≥1.5 dpr). Acessível: foco visível, `aria-*` nos acordeões/listas, alt vazio para decorativas.



Seja rápido: faça só o que está listado, sem refatorar nem explorar além do necessário.

## Aceite (cole a saída real)
`bun run lint` e `bun run build` sem erros/warnings; lista dos arquivos alterados; pendências.
