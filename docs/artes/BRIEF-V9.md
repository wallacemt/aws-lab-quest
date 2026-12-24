# V9 · Cloud Town — briefing permanente (leia ANTES de cada rodada)

Run NÃO interativo: não pergunte nada, decida e siga. Trabalhe sobre o existente. NUNCA faça commit/push. Use `bun`, nunca `npm`. Raiz: `awlq-landing/`. Responda e escreva comentários/docs em pt-BR; identificadores em inglês.

## 0. Por que existe esta rodada

A landing anterior foi reprovada pelo dono: "design muito ruim, transições sem sentido, nenhuma reatividade, nada que faça querer saber mais sobre o app". Causas: 16 seções com painéis creme repetidos, fundos que trocam de cor sem lógica, texto pequeno e sem contraste, hero sem coreografia, animações soltas. Esta é uma **repaginação radical**: 7 atos, uma ideia por tela, a arte conta a história. Leia `docs/design/ANALISE-PRE-STEALTH.md` (princípios e estrutura) antes de começar. Não copie pre-stealth: use os princípios.

## 1. Barra de qualidade (o que o dono vai julgar)

- **Os detalhes decidem.** Antes de dar uma tela por pronta, confira: alinhamento no mesmo eixo, espaçamentos múltiplos de 8, nenhum texto cortado, nenhuma sobreposição acidental, nenhum salto de layout (CLS) ao carregar imagem/fonte/dado, estados de hover/focus/active/disabled, cursor correto, imagem sem borrão (`image-rendering: auto` nas cenas; `pixelated` só em sprites pequenos), foco visível, `alt` ou `aria-hidden` correto.
- **Criatividade com critério.** Não entregue o mínimo literal do prompt. Onde o prompt deixa liberdade, proponha um toque a mais que reforce a narrativa (um micro-movimento, um estado de hover com personalidade, uma transição que explique a passagem do tempo). Cada toque precisa servir a uma destas perguntas: "isso guia o olhar?", "isso prova algo real do app?", "isso dá prazer de rolar?". Se não responde nenhuma, não faça.
- **Reatividade real.** Todo ato responde ao scroll e ao ponteiro de um jeito que o usuário percebe: elementos entram em sequência, números contam, a cena muda de hora, hotspots reagem. Nada de bloco estático que só aparece.
- **Nada genérico.** Proibido: cartões creme com sombra dura em volta de tudo, grids de 4 cartões iguais, ícones soltos sem função, textos "lorem", gradientes aleatórios, emojis como ícones (use os sprites).
- **Honestidade dos dados.** Só mostre métricas e links reais (ver §5). Nada inventado. Se a API falhar, mostre estado de erro/esqueleto honesto, nunca números falsos.

## 2. Direção de arte (fixa)

Tema: **um dia estudando AWS em Cloud Town**, cidade nas nuvens. A hora do dia avança com a rolagem: amanhecer → dia → dourado → entardecer → noite. Mascote: **Nimbo** (nuvem fofa com raio). Estilo: pixel art 8-bit "HD" (suave, não serrilhado demais).

Paleta (tokens, defina em `:root`; não use outras cores soltas):

- `--ink: #1d1233` (texto sobre claro) · `--ink-2: #3b2a63`
- `--paper: #fff6e6` (texto sobre escuro, painéis raros) · `--lilac: #c9a7f0` · `--lilac-d: #7a4fc2` · `--night: #120a2a` · `--night-2: #241446`
- `--signal: #ff9900` (laranja AWS, ÚNICO acento: botão primário, janela acesa, número em destaque, foco) · `--signal-d: #b34a00` (texto laranja sobre claro, contraste ≥ 4.5:1)
- Contraste mínimo: corpo ≥ 7:1, título grande ≥ 4.5:1, rótulos pixel ≥ 4.5:1. MEÇA (script de luminância relativa) cada combinação texto/fundo e registre no relatório final. Quando o fundo for a cena (variável), ponha o texto numa faixa/painel de vidro escuro (`rgba(18,10,42,.72)` + `backdrop-filter: blur(10px)`) ou aplique scrim em gradiente, nunca texto solto sobre arte.

Tipografia (3 papéis, nada além):

- **Display (serif)**: Instrument Serif (já baixada: `public/fonts/instrument-serif-latin-400.woff2` e `-italic`). Frases grandes. `font-display: swap` + `<link rel=preload>` do arquivo normal. Fallback `Georgia, serif`.
- **Corpo (sans)**: Nunito Sans (já existe). 17–18px desktop, 16px mobile, `line-height 1.55`, medida ≤ 62ch.
- **Pixel**: Press Start 2P SÓ em rótulos curtos, botões e números de métrica, **mínimo 12px**, `letter-spacing: .04em`, `line-height ≥ 1.5`. Nunca em parágrafo.
- Escala: `--t-display: clamp(40px, 6.2vw, 92px)`, `--t-h2: clamp(32px, 4.6vw, 64px)`, `--t-h3: clamp(22px, 2.2vw, 30px)`, `--t-label: 12px`. Títulos com `text-wrap: balance`, parágrafos com `text-wrap: pretty`.
- Movimento: **um** easing `--ease: cubic-bezier(.2,.7,.2,1)`. Durações `--d-1: 220ms`, `--d-2: 520ms`, `--d-3: 900ms`. Entrada padrão = `opacity 0→1` + `translateY(24px→0)`. Proibido misturar `steps()`, `ease-in-out` solto e `linear` (exceto marquee e ciclo de sprite).

Grade: 12 colunas, `--wrap: min(1120px, 100% - 2*var(--gutter))`, `--gutter: clamp(20px, 5vw, 48px)`. Cada ato tem a mesma anatomia: `[rótulo pixel curto] → [frase serif grande] → [cena] → [1 CTA]`. Tudo centralizado no mesmo eixo vertical, nada solto.

## 3. Assets V9 (já convertidos, em `public/art/v9/`)

Não gere nem edite imagens. Use caminhos absolutos `/art/v9/...`. Dimensões originais (px) e uso:

| Arquivo                          | px            | Uso                                                                                                                                                                                               |
| -------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `scenes/hero-street.webp`        | 3840×1632     | Ato 1 desktop/tablet. Rua com 7 lojas. Topo (0–25%) é céu limpo.                                                                                                                                  |
| `scenes/hero-street-mobile.webp` | 1440×2560     | Ato 1 em ≤ 640px. Topo 40% é céu limpo.                                                                                                                                                           |
| `scenes/desk-dawn.webp`          | 1680×2250     | Ato 2 manifesto. Topo ~25% é parede lisa bege (zona de texto).                                                                                                                                    |
| `scenes/cloud-day.webp`          | 2752×1536     | Ato 3 números. Céu azul vazio no centro (zona dos números gigantes).                                                                                                                              |
| `scenes/library-hall.webp`       | 2752×1536     | Ato 4 fase "Estudar".                                                                                                                                                                             |
| `scenes/arena-day.webp`          | 2752×1536     | Ato 4 fase "Competir".                                                                                                                                                                            |
| `scenes/podium-plaza.webp`       | 2752×1536     | Ato 4 fase "Evoluir"/ranking.                                                                                                                                                                     |
| `scenes/trophy-wall.webp`        | 2752×1536     | Ato 5 progressão. Mural com **12 nichos vazios** em grade 4×3.                                                                                                                                    |
| `scenes/notice-board.webp`       | 2752×1536     | Ato 6 depoimentos. Quadro de cortiça vazio no centro.                                                                                                                                             |
| `scenes/dusk-cafe.webp`          | 2752×1536     | Ato 7 fechamento.                                                                                                                                                                                 |
| `sky/sky-far                     | mid           | near.webp`                                                                                                                                                                                        | 3840×1200 RGBA   | Parallax de nuvens (alfa real, bordas transparentes → repetem em X). |
| `blend/blend-dawn-day            | day-golden    | golden-dusk                                                                                                                                                                                       | dusk-night.webp` | 3840×800                                                             | Faixas de transição de hora do dia entre atos (colunas externas iguais). |
| `sprites/icons-metrics.webp`     | 2048×512 RGBA | 8 colunas×2 linhas, célula 256². L1: questões, simulados, jogadores, certificações, XP, sequência, flashcards, mentor. L2: biblioteca, arena, ranking, conquistas, nível, relâmpago, baú, portal. |
| `sprites/nimbo-poses.webp`       | 2304×768 RGBA | 6×2, célula 384². L1: parado, blink, andar1, andar2, apontar, comemorar. L2: ler, pensar, dormir, surpresa, acenar, troféu.                                                                       |

Regras de uso:

- `<img>` com `width/height` explícitos, `decoding="async"`, `loading="lazy"` (exceto hero e a próxima cena), `fetchpriority="high"` só no hero. Preload no `index.html` do hero (desktop e mobile com `media`).
- Sprites: recorte via `background-position` por célula com `image-rendering: pixelated` e escala inteira quando possível. Crie componentes tipados (`<Icon name="questions" size={48}/>`, `<Nimbo pose="point" size={96}/>`) com mapa nome→índice. Animação de andar = alternar `andar1/andar2` com `steps(1)` a ~6fps.
- O fundo das cenas não é cor sólida: onde a cena não cobre o viewport, continue com gradiente que **bata exatamente** com a cor das bordas da imagem (amostre os pixels da primeira/última linha com um script Python/PIL e coloque os valores em tokens `--scene-hero-top` etc.). Zero emenda visível.
- Hora do dia: entre dois atos use a faixa `blend-*` (altura ~12–18vh, `background-size: cover`) como ponte, ou crossfade de `opacity` das duas cenas sobrepostas controlado pelo scroll. Nunca corte seco entre cenas de horas diferentes.

## 4. Mecânicas de movimento (como implementar)

Stack existente: Lenis + GSAP/ScrollTrigger já em `src/smooth-scroll.ts` (`initSmoothScroll`, `ScrollTrigger`, `reducedMotion()`). Reutilize; NÃO crie segundo sistema de scroll.

- **Palco pinado**: `.track{height: N*100vh}` + `.stage{position:sticky; top:0; height:100svh; overflow:clip}`; progresso 0→1 via `ScrollTrigger.create({trigger:track, start:"top top", end:"bottom bottom", scrub:true})`, dividido em fases. Evite `pin:true` do GSAP (duplica espaço e quebra com Lenis); prefira sticky.
- **Reveal por palavra**: quebrar o texto em `<span class="w">` (mantendo espaços e `aria-label` no pai, spans `aria-hidden`), cada palavra vai de `opacity .18` a `1` conforme o progresso.
- **Contador**: valor = `round(easeOutCubic(p) * alvo)`, formatado com `toLocaleString(locale)`, `font-variant-numeric: tabular-nums` (sem tremer). Com `prefers-reduced-motion`, mostrar o valor final direto.
- **Hotspots**: `<a>` absolutos em % sobre a cena, com anel pulsante discreto, tooltip em `role=status aria-live=polite`, teclado (Tab/Enter/Esc), alvo de toque ≥ 44×44px. Em hover/focus: a loja "acende" (brilho radial laranja com `mix-blend-mode: screen`), Nimbo aponta.
- **Tema do nav**: `IntersectionObserver` em `[data-nav="light|dark"]` → atributo no `<nav>`.
- **Orçamento**: só animar `transform`/`opacity`; `will-change` apenas durante a animação; nenhum `setState` por frame (use refs + `style.setProperty` / GSAP). 60fps em laptop médio.
- **`prefers-reduced-motion: reduce`**: sem parallax, sem scrub, sem pulso; estados finais visíveis; trocas por crossfade curto ≤ 200ms.
- Futuro (NÃO implemente agora): fase de snap entre atos no desktop. Deixe cada ato com `data-act="N"` e altura em `svh` para facilitar.

## 5. Dados e links REAIS

Dados: `useLandingData()` (`src/hooks/useLandingData.ts`) → `LandingData` em `src/services/landing-api.ts` (`stats{questions,simulados,users,certifications}`, `levels`, `achievements`, `library`, `changelog`, `reviews`, `reviewsSummary`, `certifications`, `features`). Links para o app: sempre via `appLink("/rota")` (nunca hardcode de domínio). Rotas reais confirmadas em `awlq-app/src/app/(app)`:
`/arena`, `/leaderboard`, `/simulado`, `/biblioteca`, `/mentor`, `/flashcards`, `/changelog`, `/achievements`, `/jornada`, `/trilhas`, `/kc`, `/lab`, `/avaliar`, `/home`, `/noticias`, `/quiz-diario`; auth: `/register`, `/login`.

- Botão primário "Começar grátis" → `appLink("/register")`; secundário "Entrar" → `appLink("/login")`.
- Cada função mostrada (loja da rua, fase do app, nível, conquista) liga para a rota real correspondente. Cada número mostra o rótulo do que mede.
- Reviews reais com média e contagem; botão "Avaliar" → `appLink("/avaliar")`. Estado vazio honesto, sem "0 avaliações" de baixo contraste.
- Textos em pt-BR e en via `src/i18n` (`useI18n().t`); crie as chaves nos dois idiomas. Copy: curta, concreta, benefício antes de feature, voz amigável e direta ("Cada simulado vira XP."). Nada de jargão vazio.

## 6. Arquitetura de código (nesta repaginação)

- Novos atos em `src/acts/` (um arquivo por ato: `Act1Street.tsx`, `Act2Manifesto.tsx`, …) + `src/acts/acts.css` importado em `main.tsx` **depois** de `styles.css`. Estado do cascade: `src/styles.css` tem ~2.8k linhas com camadas sobrepostas e regras duplicadas (principalmente `.hero`). **Não** adicione mais um bloco de override lá. Prefixe tudo novo com `.v9` (ou escopo por `.act`) e **remova** do `styles.css` os blocos que ficarem mortos quando os componentes antigos saírem de cena. Ao fim de cada rodada rode `grep` nas classes removidas para garantir que nada órfão fique.
- Compartilhado em `src/acts/shared/`: `Sprite.tsx` (`Icon`, `Nimbo`), `useActProgress.ts` (progresso de palco pinado 0→1 via ScrollTrigger, sem re-render por frame), `WordReveal.tsx`, `CountUp.tsx`, `Hotspot.tsx`, `tokens.css`.
- Componentes antigos que saem do fluxo (`Journey`, `Chapter`, `Companion`, `StarField`, `Marquee`, `Benefits`, `Faq`, etc.): só remova de `App.tsx`/render quando o ato substituto estiver pronto; apague o arquivo quando não houver mais import (`grep -rn`). Mantenha `LoadingScreen`, `enterLanding`, cursor, `useLandingData`, `landing-api`, i18n.
- TypeScript estrito, sem `any`, sem `@ts-ignore`. ESLint com `--max-warnings=0`. Componentes pequenos, efeitos com cleanup completo (kill de ScrollTriggers/listeners).

## 7. Verificação (obrigatória, antes de declarar pronto)

1. `bun run lint` → sem avisos. 2. `bun run build` → "built in". Leia a saída real.
2. Não há Chromium no seu ambiente: não declare "visualmente ok". No relatório final liste, por ato, **o que o dono deve conferir no navegador** (ex.: "hotspot da Arena alinhado com o coliseu em 1440×900 e 390×844").
3. Escreva ao final `docs/codex/v9/RELATORIO-<rodada>.md`: arquivos criados/alterados/removidos, decisões, contrastes medidos (tabela cor/cor/razão), pendências honestas e qualquer coisa que não conseguiu fazer. Se algo falhar, diga que falhou; não esconda.
4. Responsividade-alvo: 390×844, 768×1024, 1440×900, 1920×1080. Sem scroll horizontal em nenhuma.
