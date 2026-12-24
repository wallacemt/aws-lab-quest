# Fase A — tela de título, cenas V7 e FAQ (landing awlq-landing)

Leia antes: `../AGENTS.md`, `../CLAUDE.md`, `public/art/v7/GUIA-DE-ARTE.md`, `public/art/v7/atlas.json`, `public/art/v7/nine-slice.json`, `src/story/Journey.tsx`, `src/components/World.tsx`, `src/sections/Hero.tsx`, `src/styles.css`. Responda/documente em pt-BR. Use bun. NÃO faça commit nem push. NÃO gere nem edite imagens (a arte já existe em `public/art/v7/**` com .png/.webp/@2x e wallpapers em `public/art/v8/wall/*.webp`). Direção de arte: pixel art 8-bit retrô; use `image-rendering: pixelated` nas imagens, sem blur/sombras difusas, só contornos duros e deslocamentos inteiros.

## Tarefas

1. **Hero como tela de título.** Fundo `v7/title/sky.webp` (desktop) e `sky-mobile.webp` (≤ 768px) via `<picture>`/classes, `emblem-frame` atrás do h1 ou do título "AWS Lab Quest" (texto HTML por cima), botão principal sobre `press-start` com rótulo "Pressione Start" (i18n). Mantém o Nimbo e o CTA para /register. O hero cabe em 100svh (nav, título, CTA e visual completos nas larguras 375x667, 768x1024, 1365x652, 1920x1080). Preserve o LCP: imagem do hero eager/high priority, resto lazy.
2. **Cenas nas seções sem fundo.** Em `Journey.tsx`/`World`, troque os gradientes lisos de Biblioteca/Métricas/Depoimentos/Changelog por cenas: Biblioteca → `scenes/inventory`, Níveis e Conquistas → `scenes/trophy-hall`, Depoimentos → `scenes/camp`. Fundo `background-size: cover`, `background-position: center bottom`, cartões com `hud/panel-light` ou `hud/panel` em 9-slice (`border-image`, valores de `nine-slice.json`, centro opaco para o texto). O texto nunca fica diretamente sobre áreas detalhadas.
3. **FAQ novo** (`src/sections/Faq.tsx`) antes do CTA final, fundo `scenes/tavern`, acordeão acessível (`<details>` ou botão com aria-expanded), painel `hud/panel`. 5 perguntas em pt-BR/en/es nos três arquivos de `src/i18n/`: é grátis?, de onde vêm as questões?, quais certificações existem?, funciona no celular?, quanto tempo estudar por dia? (respostas curtas e honestas, sem números inventados; para fatos do produto use apenas o que está em `../README.md`/`../CLAUDE.md`).
4. **CTA final como tela de vitória.** `FinalCta`: fundo `victory/sky`, `victory/chest-open` ao lado do botão, título tipo "Missão cumprida? Falta a sua." (i18n); `footer/cloud-bed` sob o Nimbo dormindo no footer.
5. **Barra de XP.** Já existem as chaves `xp`/`scrollProgress`/`complete`: confira o componente atual (Nav/`ScrollProgress`) e aplique a moldura `hud/xp-frame` (9-slice) sem quebrar o comportamento.
6. **Responsividade e performance.** Cada seção alterada com `min-height: 100svh` ou conteúdo que caiba na viewport, `clamp()` para tamanhos, mobile ≥ 320px sem scroll horizontal. Imagens abaixo da dobra com `loading="lazy"`, `decoding="async"`, `width`/`height`. Use as versões `.webp` (e `@2x` com `srcset`/`image-set` em telas ≥ 1.5 dpr). Respeite `prefers-reduced-motion`.

## Aceite (rode e cole a saída real)

- `bun run lint`, `bun run build` (tsc + vite) sem erros nem warnings.
- Nenhum texto hardcoded fora de i18n (pt-BR, en, es completos; teste `bun test scripts/landing.test.ts` se existir).
- Liste os arquivos alterados e o que ficou pendente. Não toque em `awlq-app`, `docs/artes` nem na arte.
