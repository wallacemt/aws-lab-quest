# Rodada 8 — Loading novo + saída em "onda de nuvens"

Run NÃO interativo: não pergunte, continue sobre o existente, sem commit/push. PRIMEIRO leia por inteiro `docs/codex/v9/00-BRIEF.md` (barra de qualidade: os DETALHES decidem; criatividade com critério; tokens; easing único; reduced-motion; verificação) e `docs/codex/v9/RELATORIO-r7b.md`. Depois leia: `src/App.tsx`, `src/components/LoadingScreen.tsx`, `src/intro.ts`, `src/hooks/useLandingData.ts`, `src/services/landing-api.ts` (progresso, timeout de 8 s), `src/acts/Act1Street.tsx` (como usa `entered`), `src/smooth-scroll.ts`, `src/main.tsx`, `src/art.ts*`/`src/components/art.tsx` (registro de arte do loading antigo) e os trechos de loading de `src/styles.css` (`grep -n "loading\|intro-view\|snapshot-taken\|view-transition"`).

## Diagnóstico (já verificado, não precisa re-investigar)

1. `enterLanding` revela a landing após 350 ms ou quando a imagem da rua decodifica; **o carregamento da API não entra na conta**. O loader some quase imediatamente.
2. Durante o fade de 0,18 s a landing (nav + hero) fica visível POR BAIXO do loader: parecem duas telas sobrepostas ("loading duplicado"). Em dev, `React.StrictMode` também pode montar/desmontar efeitos duas vezes: garanta que o ciclo do loader é idempotente (um único `gsap.timeline`, cleanup que mata tudo, nada de dupla chamada de `finish`).
3. O loader é arte antiga (fundo azul chapado, painel v2 com 9-slice, `loadingWide/Tall/Ultra`, `loading/bg`, `loading/tips`, barra `v2/loading`), com 3 camadas de CSS empilhadas e resto de `view-transition` (`.intro-view`, `.snapshot-taken`, `intro-snapshot-hold`).
4. Não existe a saída em onda.

## Objetivo (comportamento que o dono pediu)

**A. Tempo.** O loader permanece até a API responder. Depois que os dados chegam (sucesso OU erro) ele ainda segura um tempo extra para a saída não parecer um corte. Em erro 500/timeout/offline ele **segue para a landing com o `fallback`** (sem loading infinito).
**B. Visual.** Simples, memorável, discreto: não pode roubar a ênfase do app.
**C. Saída.** Onda de nuvens: camadas de nuvens **sobem de baixo para cima e cobrem a tela**; no cobrimento total o loader é desmontado e a landing fica visível por baixo; as nuvens então **descem** revelando o app, como uma onda que vem e leva o loading.

## Máquina de estados e tempos (centralize em `src/loading/timing.ts`, constantes nomeadas)

```
MIN_SHOW      = 1400 ms   // tempo mínimo desde a montagem do loader
HOLD_AFTER    = 700 ms    // espera extra DEPOIS que os dados assentam (sucesso ou erro)
HARD_CAP      = 9000 ms   // teto absoluto; passou disso, sai com o fallback
COVER_DUR     = ~1.3 s    // subida/cobertura (camadas escalonadas)
UNCOVER_DUR   = ~1.5 s    // descida/revelação
```

Fases: `loading` → (quando `settled && agora ≥ montagem+MIN_SHOW && agora ≥ settledAt+HOLD_AFTER`, ou HARD_CAP) → `covering` → `covered` (callback `onCovered`: landing passa a `visibility: visible`; loader (conteúdo) sai do DOM; hero fica na posição inicial) → `uncovering` (callback `onUncoverStart`: `entered = true`, a coreografia do hero começa junto com a descida, com atraso de ~0,25 s para os textos só aparecerem quando o céu já estiver limpo) → `done` (desmonta o overlay inteiro, devolve o scroll, `aria-busy` false).

- "assentado" = `useLandingData().loading === false` (já vira false também no erro, com `fallback`). NÃO altere `loadLandingData`/o timeout de 8 s.
- Pré-requisitos antes de iniciar `covering`: as 4 imagens da onda decodificadas (`img.decode()` com teto de 1,5 s para não travar) e a imagem do hero (`/art/v9/scenes/hero-street(.mobile).webp`, a mesma do `preload`) decodificada com teto de 2 s. Nunca esperar além do `HARD_CAP`.
- Se o usuário trocar de aba (visibilitychange hidden) durante o loading, não perca o estado: ao voltar, continue pelos mesmos relógios (use `performance.now()`, não contadores de frames).
- Reduced-motion: sem onda; crossfade de 250 ms (overlay → landing). Os tempos MIN/HOLD continuam (reduzidos pela metade é aceitável; documente).

## Assets (já em `public/art/v9/loading/`, webp sem perda, alfa real)

- `cloud-wave-back.webp` (corpo `#b79be6`), `cloud-wave-mid.webp` (`#d9c6f2`), `cloud-wave-front.webp` (`#fff4e2`): cada um 3840×1400, **repete perfeitamente na horizontal**. Anatomia (medida): linhas 0–~40 transparentes; o recorte de nuvens ocupa aprox. as linhas 40–360 (back), 48–488 (mid), 48–360 (front); abaixo disso o corpo é 100% opaco e SÓLIDO até a última linha (use a cor do corpo como `background-color` de reforço se precisar estender).
- `cloud-puffs.webp`: 2560×640 RGBA, 4 nuvenzinhas soltas (células de 640×640, 4 colunas × 1 linha) para voar à frente da onda.
- Nimbo: `/art/v9/sprites/nimbo-poses.webp` (componente `Nimbo` em `src/acts/shared/Sprite.tsx`). Poses úteis: `idle`, `blink`, `sleep`, `wave`, `cheer`.
- Nada de gerar/editar imagens. Adicione `<link rel="preload" as="image" type="image/webp">` das 3 camadas no `index.html` (são ~8 KB cada).

## Cena do loader (discreta, memorável)

- Fundo: gradiente de céu do amanhecer que **bate com o topo do hero** (use os tokens `--scene-hero-*` já definidos em `src/acts/shared/tokens.css`/`acts.css`; se faltar, amostre). Sem painel, sem moldura, sem barra grossa. Quando a onda cobrir, o fundo não importa (fica coberto).
- Centro (eixo vertical e horizontal exatos, `100svh`): **Nimbo** 112px (96px no mobile) flutuando num bob suave (translateY ±6px, 2.4 s, `--ease`), piscando a cada ~3,2 s (alterna `idle`/`blink`), **sombra elíptica** pixel sob ele que encolhe/expande com o bob; abaixo, rótulo pixel 12px "CLOUD TOWN" (cor `--ink`), e sob ele uma **linha de progresso** fina (3px de altura, largura 168px, raio 2px, trilho `rgba(29,18,51,.14)`, preenchimento `--signal`). Progresso real quando `progress` (0–1) existir; se `null`, preenchimento indeterminado discreto (faixa que desliza). Nunca regride; ao assentar, vai a 100% com `--d-2`.
- **Linha de status** (uma só, pixel 12px, `--ink-2`, alvo de contraste ≥ 7:1 sobre o gradiente): textos curtos que trocam a cada ~1,6 s com crossfade (`opacity`), 3 mensagens por idioma (pt-BR, en, es): "Acordando o Nimbo…", "Abrindo as lojas…", "Quase lá…". Quando assenta: "Tudo pronto!" e o Nimbo troca para `cheer` por ~500 ms antes da onda. Sem rotação de dicas/imagens de dicas (remova `tips` e `loading/tips`).
- Detalhe memorável com critério (escolha UM e faça bem feito): a "pose" do Nimbo muda com o estado (dormindo no começo se demorar > 2,5 s → `sleep` com "z" pixel sutil; acorda e acena (`wave`) quando os dados chegam). Não adicione mais elementos.
- Acessibilidade: container `role="status"` `aria-live="polite"` com o texto do status; `aria-busy="true"` no `.page` durante o loading; imagem do Nimbo `aria-hidden`; a landing continua `inert` até `onUncoverStart`. Foco: ao terminar, mover foco para `#conteudo` só se nenhum elemento foi focado pelo usuário (sem roubar foco).
- Mobile (390×844): mesma composição, tamanhos reduzidos, nada cortado; respeitar `env(safe-area-inset-*)`.

## A onda (`src/components/LoadingWave.tsx`)

- Overlay `position: fixed; inset: 0; z-index` acima de tudo (acima do nav, `--z-nav`+); `pointer-events: auto` enquanto cobre; `none` ao descer; `overflow: hidden`; `contain: layout paint`.
- 3 camadas (`back`, `mid`, `front`), cada uma um `div` `position:absolute; left:0; bottom:0; width:200%` (ou largura adequada), `height: max(120svh, 720px)`, `background: url(...) repeat-x bottom / auto 100%`, animadas só com `transform` (GSAP). Estado inicial `translate3d(0, 105%, 0)` (fora da tela, abaixo). Cobertura: `y → 0%` (o topo irregular das nuvens precisa ficar ACIMA do topo da viewport: com altura ≥ 120svh o corpo sólido preenche a tela; confira a geometria com a anatomia medida acima e ajuste a altura para que, em 390×844, 768×1024, 1440×900 e 1920×1080 e ultrawide 3440×1440, a tela fique 100% coberta por corpo sólido sem fresta em cima, sem ver o loader atrás).
- **Subida** (profundidade): `front` mais rápida, `back` mais lenta, escalonadas para TODAS terminarem a cobertura quase juntas (≈1,3 s): ex. back começa em 0 s dura 1,3 s; mid começa em 0,1 s dura 1,1 s; front começa em 0,22 s dura 0,95 s. Easing `--ease` (`cubic-bezier(.2,.7,.2,1)` via `CustomEase`, como em `Act1Street` — reutilize `actEase`).
- **Deriva horizontal** durante a onda: cada camada desliza no eixo X em sentidos/velocidades diferentes (back −3%, mid +4%, front −6% ao longo da animação), dando a sensação de vento. A camada tem 200% de largura e como o PNG repete, o deslocamento nunca mostra emenda.
- **Puffs** (`cloud-puffs`): 6 a 8 nuvenzinhas (recortes do spritesheet via `background-position`, tamanhos 120–280px, `image-rendering: auto` pois são arte HD; nada de `pixelated` aqui) à frente da onda, que **sobem mais rápido** que as camadas (parallax 1.4×) e saem por cima; na descida, 3 a 4 delas descem atrás da frente. Posições X distribuídas, determinísticas (sem `Math.random` por render; use uma tabela fixa). Opacidade 0→1 na entrada.
- **Descida**: ordem inversa (front sai primeiro, depois mid, depois back), cada uma `y → 105%`, ~1,5 s total, mesmo easing. O hero já deve estar visível e posicionado quando o topo das nuvens começar a descer.
- Um **brilho** sutil: no instante do cobrimento total, um flash muito leve (overlay `--paper` a 0→.18→0 em 280 ms) apenas se não competir; senão omita. Prefira omitir se ficar "piscando".
- Limpeza: tudo numa `gsap.timeline` única criada em `useLayoutEffect`/`useEffect` com `ctx.revert()`/kill no cleanup. O componente expõe callbacks `onCovered`, `onUncoverStart`, `onDone` e é controlado por uma prop `phase`/comando `start()`, sem estado React por frame.
- Performance: `will-change: transform` só durante a onda; remova depois. Sem `filter`, sem `box-shadow` animado, sem `backdrop-filter` no overlay.

## Integração (App/intro) e limpeza

- Reescreva `LoadingScreen.tsx` (UI do loader) e crie o orquestrador `src/loading/useLoadingGate.ts` (relógios MIN/HOLD/HARD_CAP, preloads, fases, callbacks). `App.tsx`: renderiza `<LoadingScreen/>` + `<LoadingWave/>` num ÚNICO overlay; `entered` passa a significar "onda começou a descer" (coreografia do hero) e o `inert` sai aí. Remova `enterLanding` de `intro.ts` (apague o arquivo se ficar vazio). Remova o `visibility:hidden` de `.landing:not(.is-entered)`, substituindo por controle explícito em dois estágios: `visibility:hidden` até `onCovered`, interativo/animando depois (sem flash).
- Scroll: continua travado (`html:has(.loading-screen)` ou classe própria) até `done`; `initSmoothScroll` só inicia em `done` (ou em `entered`, mas sem permitir scroll antes de `done`); `ScrollTrigger.refresh()` após `done`. O cursor customizado (`AwsQuestCursor.setLoading`) continua refletindo o estado (true durante loading, false ao `onUncoverStart`).
- **Apague** o código morto do loader antigo: `src/components/Scene.tsx` se ficar sem uso, chaves de arte `loadingWide/Tall/Ultra`, `loading/bg`, `loading/tips`, `.loading-*`, `.loading-v4`, `.intro-view*`, `.snapshot-taken`, `intro-snapshot-hold`, `bar-sweep` se órfão, e qualquer `startViewTransition`. Use `grep -rn` antes e depois. NÃO apague arquivos de imagem de `public/` (apenas liste no relatório quais ficaram órfãos).
- Todos os textos em pt-BR, en, es (`src/i18n/*`); remova as chaves de dicas (`tip1..tip4`) se ficarem sem uso.
- Tokens, `.v9`, sem valores mágicos: use as variáveis. TypeScript estrito, ESLint zero avisos.

## Detalhes que contam (confira cada um)

- Em nenhum frame o nav/hero aparece por cima do loader (a "duplicação" some). Em nenhum frame existe uma tela vazia/branca entre loader e onda.
- Em nenhum frame do cobrimento existe fresta mostrando o loader atrás depois de `covered`; e depois de `covered` o loader (conteúdo) já foi desmontado.
- A onda cobre também em viewports muito largos e muito estreitos; não gera scroll horizontal.
- O texto do status nunca muda de largura de forma que cause tremor (largura reservada em `ch`, `text-align:center`).
- O loader é idêntico em pt/en/es sem quebrar linha.
- Sem CLS no hero depois da onda; a coreografia do hero só começa quando o céu já está limpo.
- `prefers-reduced-motion`: nenhum bob, nenhum drift, nenhum puff; crossfade curto.
- Hard cap: se a API nunca responder (simule com `fetch` pendurado), a landing sai em ≤ 9 s com o fallback.

## Entrega

`bun run lint`, `bun run build` e `bun test scripts/landing.test.ts` com saída real. Relatório `docs/codex/v9/RELATORIO-r8.md`: arquivos criados/alterados/removidos, a tabela dos tempos finais, como foi evitada a dupla execução (StrictMode), contrastes medidos (rótulo/status sobre o gradiente), imagens órfãs em `public/`, e a lista "o que o dono deve conferir no navegador" (loader em 390 e 1440; API lenta; API com erro 500; reduced-motion; subida/descida da onda sem fresta). Se algo não foi possível, diga.
