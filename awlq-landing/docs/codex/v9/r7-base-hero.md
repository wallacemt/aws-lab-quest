# Rodada 7 — Fundação V9 + Nav + Ato 1 (a rua)

Run NÃO interativo: não pergunte, continue sobre o existente, sem commit/push. PRIMEIRO leia por inteiro `docs/codex/v9/00-BRIEF.md` e `docs/design/ANALISE-PRE-STEALTH.md`; eles são regras desta tarefa. Leia também `src/App.tsx`, `src/sections/Hero.tsx`, `src/components/Nav.tsx`, `src/components/LoadingScreen.tsx`, `src/intro.ts`, `src/story/Journey.tsx`, `src/main.tsx`, `index.html` e o início de `src/styles.css` (fontes, tokens, loading) antes de editar.

## Escopo desta rodada (só isto)

A) fundação compartilhada; B) novo Nav; C) Ato 1 "a rua" substituindo o Hero. Os demais atos NÃO entram agora: o restante da página (Journey antigo) continua renderizando abaixo do Ato 1 até as próximas rodadas. Mesmo assim, a transição Ato 1 → conteúdo antigo não pode ter corte seco: termine o Ato 1 com a faixa `blend-dawn-day` (ponte), com a cor de saída batendo com o início da seção seguinte (se a seguinte for creme/escura, use um gradiente curto até ela).

### A) Fundação

1. `src/acts/shared/tokens.css`: `:root` com TODOS os tokens do briefing (cores, `--t-*`, `--ease`, `--d-*`, `--wrap`, `--gutter`, z-index scale `--z-nav: 50; --z-hotspot: 20; --z-content: 10`). `@font-face` de Instrument Serif (normal e italic, `font-display: swap`) apontando para `/fonts/instrument-serif-latin-400(.|-italic.)woff2`. Preload da serif normal em `index.html`. Importe `tokens.css` e `src/acts/acts.css` em `main.tsx` DEPOIS de `styles.css`.
2. `src/acts/shared/Sprite.tsx`: `Icon` (16 ícones do `icons-metrics.webp`, nomes em inglês: `questions, mock-exams, players, certifications, xp, streak, flashcards, mentor, library, arena, ranking, achievements, level, lightning, chest, portal`) e `Nimbo` (12 poses: `idle, blink, walk1, walk2, point, cheer, read, think, sleep, surprise, wave, trophy`). Recorte por `background-position` com `background-size` em múltiplos da grade (8×2 e 6×2). `aria-hidden` por padrão; prop `label` opcional vira `role="img" aria-label`. Props `size` (px de lado da célula renderizada). `Nimbo` com prop `walking` que alterna walk1/walk2 (~6fps, `steps(1)`, pausa em reduced-motion).
3. `src/acts/shared/useActProgress.ts` (progresso de um palco pinado: recebe `ref` do track, devolve callback/ref `onProgress(p)` via `ScrollTrigger`, sem re-render por frame; cleanup completo) e `WordReveal.tsx` e `CountUp.tsx` conforme briefing §4. Mesmo que só o Ato 2/3 os use depois, entregue-os testáveis agora (exporte e use `WordReveal` no subtítulo do hero? NÃO: só crie e deixe prontos).
4. Escopo CSS: tudo novo sob `.v9`. Adicione a classe `v9` ao wrapper `.landing` em `App.tsx`.

### B) Nav novo (`src/components/Nav.tsx` reescrito; CSS em `acts.css`)

- Pílula flutuante de vidro, centralizada no topo (`top: 16px`, largura `min(960px, 100% - 24px)`, altura 56px, raio 999px, `background: rgba(18,10,42,.62)`, `backdrop-filter: blur(14px) saturate(1.2)`, borda 1px `rgba(255,246,230,.22)`). Esquerda: logo (`/logo.png` ou o que o Nav atual usa) + wordmark curto em pixel 12px. Centro: 3 âncoras ("O app", "Progressão", "Depoimentos") apontando para ids dos atos (`#app`, `#progressao`, `#depoimentos`; crie os ids reais já no Ato 1 só se existirem; para os ainda inexistentes use `#conteudo`-seguro: o link só ativa quando o alvo existir, senão fica oculto). Direita: botão primário "Começar grátis" → `appLink("/register")` (laranja `--signal`, texto `--ink`, pixel 12px).
- Estados completos: hover (sobe 1px, brilho), focus-visible (anel 3px `--signal`), active (desce), link ativo marcado (sublinhado de 2px laranja). Alvo ≥ 44px de altura clicável.
- **Tema por cena**: `data-nav="dark|light"` lido por IntersectionObserver nas seções (`[data-nav]`); com `light` a pílula vira `rgba(255,246,230,.78)` com texto `--ink`. Transição 220ms.
- Linha de progresso: 2px no topo da página, cor `--signal`, `transform: scaleX(p)` atualizado por `requestAnimationFrame` sem re-render; REMOVA a barra de progresso e os capítulos/ícones grandes do nav antigo.
- Mobile (≤ 640px): logo + botão; âncoras somem (sem hambúrguer). Seletor de idioma (se existir hoje) permanece, pequeno, sem poluir.
- Respeita `inert`/`aria-busy` do landing durante o loader (não quebre `enterLanding`).

### C) Ato 1 — a rua (`src/acts/Act1Street.tsx`, substitui `src/sections/Hero.tsx` no `App.tsx`; apague `Hero.tsx` e CSS `.hero*` morto do `styles.css` ao final, conferindo com grep)

**Conceito**: a pessoa chega em Cloud Town ao amanhecer. A rua é o menu do app: cada loja é uma função REAL; passar o mouse/tocar revela o que faz e leva para a rota real.

Estrutura (desktop/tablet > 640px), altura `100svh` (min 640px), `data-act="1" data-nav="dark"`, id `inicio`:

- Fundo: gradiente de céu que bate EXATAMENTE com o topo de `hero-street.webp` (amostre a primeira linha com PIL; faça um gradiente vertical do topo do viewport até o início visível da imagem) + camadas `sky-far`, `sky-mid` (parallax lento por ponteiro e por scroll, ±12px/±24px, só transform) + a rua `hero-street.webp` ancorada no rodapé, `width: 100%`, `height:auto` (aspecto 3840:1632) com `min-height: 58svh` (se a imagem ficar mais baixa que isso, aumente `width` e centralize; as lojas das pontas podem cortar levemente, mas os hotspots devem acompanhar a imagem, então posicione-os DENTRO do mesmo wrapper escalado por % e use `object-position`/wrapper com `aspect-ratio` consistentes para que os % coincidam com a arte em qualquer viewport).
- Texto (zona de céu, acima da rua): rótulo pixel "CLOUD TOWN · AWS LAB QUEST" (12px), título serif `--t-display`, máx. 2 linhas, `text-wrap: balance`, cor `--ink` com contraste medido contra o céu (se não passar ≥ 4.5:1 em toda a faixa, use scrim leve em gradiente `rgba(255,246,230,.55)`); copy sugerida (pode melhorar mantendo curta): título "Estude AWS como quem joga." com "joga." em itálico serif na cor `--signal-d`; subtítulo 1 frase com UMA métrica real da API (ex.: "{questions} questões, {simulados} simulados e um ranking de verdade."), com fallback honesto sem número quando `stats` indisponível. CTA primário "Começar grátis" + secundário link "Já tenho conta" (→ `/login`). Nada mais competindo.
- Dica discreta abaixo do CTA ou perto da rua: "Passe o mouse nas lojas" (toque no mobile) com ícone de Nimbo apontando; some após a primeira interação.
- **7 hotspots** (centro x%, y% em relação à imagem 3840×1632; calibre se necessário lendo a imagem com a grade `docs/codex/v9/hero-grid.png`):
  1. Arena — x 9, y 50 → `/arena` · "Arena de chefes: derrote o boss respondendo certo."
  2. Ranking — x 24, y 52 → `/leaderboard` · "Ranking: suba de nível e apareça entre os melhores."
  3. Simulados — x 35, y 48 → `/simulado` · "Simulados cronometrados com revisão de cada resposta."
  4. Biblioteca — x 51, y 50 → `/biblioteca` · "Biblioteca de materiais da comunidade."
  5. Mentor IA — x 67, y 45 → `/mentor` · "Mentor IA: tire dúvidas sem sair do estudo."
  6. Flashcards — x 79, y 50 → `/flashcards` · "Flashcards para fixar o que cai na prova."
  7. Novidades — x 93, y 52 → `/changelog` · "Veja o que mudou na última versão." (use `data.version` real se existir).
     Cada hotspot: `<a>` com `aria-label`, área ≥ 44px (na prática ~7% da largura), anel pulsante sutil (`::after`, 2.4s, desligado em reduced-motion e depois da primeira interação), hover/focus: brilho radial laranja (`mix-blend-mode: screen`, opacidade 0→.55 em `--d-2`) sobre a loja, tooltip-balão pixel (painel `--night` 92% opaco, texto `--paper`, título pixel 12px + 1 linha de corpo 15px, seta apontando para a loja, nunca sai da viewport: se estourar à esquerda/direita, ancore à borda). Tooltip também aparece por teclado (focus) e some com Esc. O ponteiro do Nimbo (um `Nimbo pose="point"` 72px) caminha até o hotspot ativo (transform, 520ms `--ease`).
- Mobile (≤ 640px): usa `hero-street-mobile.webp` (1440×2560) em `object-fit: cover; object-position: 50% 100%`, texto no terço superior (céu liso), **3 hotspots** sobre a imagem móvel (Arena x14 y70 → `/arena`; Biblioteca x50 y65 → `/biblioteca`; Ranking x82 y70 → `/leaderboard`; use a grade `docs/codex/v9/hero-mobile-grid.png`) e logo abaixo uma fileira rolável horizontal de "chips" para as outras funções reais (Simulados, Mentor IA, Flashcards, Novidades) com ícone do sprite + rótulo, alvo ≥ 44px. Sem tooltip flutuante no mobile: toque no hotspot abre um cartão curto fixo na base com descrição + botão "Abrir" (a primeira toque revela, o segundo navega) — ou simplesmente navega se preferir, mas documente.

**Coreografia de carga (≈ 2,2 s após `entered`)** — implementar com uma timeline GSAP única, easing do briefing, respeitando reduced-motion (estado final imediato):

- 0,0 s: o loader sai (já existe `enterLanding`; sincronize o início depois dele, não duplique).
- 0,0–0,6 s: céu e rua entram com `translateY(40px→0)` + `opacity 0→1`, parallax assenta.
- 0,5 s: rótulo pixel; 0,7 s: título (linha 1 depois linha 2, 120ms de intervalo, cada uma `opacity+translateY(24px)` 0,9 s); 1,0 s subtítulo.
- 1,2–1,8 s: as lojas "acendem" da esquerda para a direita, 120ms entre uma e outra (um pulso rápido de brilho em cada hotspot, sem ficar piscando depois); a janela do mirante (library, x 51) e a janela do mail por último.
- 1,6 s: botões sobem; Nimbo entra caminhando pela rua da esquerda até a posição inicial (walk1/walk2), depois fica `idle`/`blink` a cada ~4 s.
- Depois: nada em loop agressivo. Só o blink do Nimbo e o anel sutil dos hotspots antes da primeira interação.
- **Reação ao scroll**: ao rolar os primeiros 40% do hero, a rua sobe levemente (parallax 0,85), o texto esmaece/sobe 24px, e a `blend-dawn-day` aparece no rodapé do ato como ponte; sem `scrub` pesado (usar `quickTo`).
- **Reação ao ponteiro** (apenas `pointer: fine`): parallax das nuvens e leve inclinação da rua (±6px) por `pointermove` com `requestAnimationFrame`.

Detalhes que contam (confira cada um): nada sobreposto ao título; botões com altura 52px e padding horizontal 28px; a cor do texto sobre o céu tem contraste medido; imagem do hero com `width/height` explícitos (sem CLS); fonte serif com fallback de métrica similar para não saltar o título; `alt=""` na cena (decorativa) e os hotspots carregam a semântica; o Ato 1 funciona sem JS de scroll (conteúdo visível mesmo se GSAP falhar); `:focus-visible` com anel `--signal` 3px + offset 3px; o cursor customizado do projeto (`data-cursor="pointer"`) nos elementos clicáveis; nenhum scroll horizontal; Nimbo nunca cobre o título ou o CTA (se colidir, caminha por cima da calçada, y ≥ 72% da rua).

## Remoções desta rodada

- `Hero.tsx` e seu CSS morto; barra de progresso e capítulos antigos do Nav; o `Companion` flutuante deixa de renderizar em `App.tsx` (apague o arquivo se não houver mais import e remova o CSS `.story-companion*` morto).
- Confirme com `grep -rn` que nenhuma classe removida ficou referenciada.

## Entrega

`bun run lint` e `bun run build` com saída real. Relatório `docs/codex/v9/RELATORIO-r7.md` (veja briefing §7), incluindo: tokens de cor amostrados do topo da imagem, tabela de contrastes medidos, lista "o que o dono deve conferir no navegador" (Ato 1 em 390×844, 768×1024, 1440×900, 1920×1080), e o que ficou pendente.
