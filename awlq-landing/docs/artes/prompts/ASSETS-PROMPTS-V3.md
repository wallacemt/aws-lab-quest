# AWS Quest — Assets V3 (polimento da landing, depoimentos, arena, i18n)

Complementa V1 e V2 (**nada do que já existe precisa ser refeito**). Todos os prompts usam o **Bloco de estilo + negative prompt da seção 1 do `ASSETS-PROMPTS.md`** e as regras do item 0 do V2 (referências `mascot-idle.png` + `hero-near.png`, fundo transparente salvo quando dito, sem texto, sem logos AWS, nearest-neighbor, entrega em `awlq-landing/public/art/v3/<pasta>/`, registrar no manifesto).

> Este lote é **menor** que o V2: boa parte do feedback do vídeo é correção de código (sprites, transições, scroll, proporções). Aqui só entra o que exige arte nova.

## 1. Diagnóstico do vídeo → decisão

| Ponto                                                          | Causa provável                                                                                                                   | Resolução                                                                                                                                                                                                               |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fade/transição inicial brusca                                  | troca de camadas sem easing/sobreposição                                                                                         | **Código** (GSAP timeline + View Transitions API quando suportada; sem arte nova)                                                                                                                                       |
| Scroll pouco suave                                             | Lenis com lerp alto / `scrub: true` sem suavização                                                                               | **Código** (Lenis `lerp≈0.08`, `scrub: 1`, `ScrollTrigger` ligado ao ticker do Lenis)                                                                                                                                   |
| Header ruim (fundo sem sentido, abas = cartuchos iguais)       | moldura reaproveitada, mesmo ícone para tudo                                                                                     | **Arte nova**: ícone próprio por item + placa de header limpa (item 2)                                                                                                                                                  |
| Barra de XP da jornada                                         | funciona, falta acabamento                                                                                                       | **Código** + arte do estado "completa" (item 2)                                                                                                                                                                         |
| Glitch de frame no loop do Nimbo                               | frames fracionados (`background-position` com escala não inteira), `steps()` com largura errada, troca de sheet sem pré-carregar | **Código**: componente `Sprite` único (frame por índice, px inteiros, `canvas` ou `overflow:hidden`, pré-decodificação, sem trocar `src` visível) + script que valida `largura == frame_w × colunas` de todos os sheets |
| Acessórios/boss/elementos fora de proporção                    | overlays escalados à mão, sem âncora por estado                                                                                  | **Código**: tabela de âncora por estado medida a partir do bounding box dos PNGs; escala inteira; testes visuais                                                                                                        |
| Transição entre seções "com divisão"                           | cada seção com fundo/divisor próprio                                                                                             | **Arte nova**: fundos contínuos que se emendam (item 3) + remover divisores/bordas                                                                                                                                      |
| Console pequeno, itens sem organização                         |                                                                                                                                  | **Arte nova**: console grande + grade de slots (item 4)                                                                                                                                                                 |
| Imagens cortadas                                               | `object-fit`/`background-size` errados                                                                                           | **Código** (proporção preservada, `aspect-ratio`, `image-rendering: pixelated`)                                                                                                                                         |
| Arena: boss maior, encolhe conforme perde vida; mais elementos |                                                                                                                                  | **Arte nova** (item 5) + código                                                                                                                                                                                         |
| Seção "Mantenha a sequência"                                   | sem necessidade                                                                                                                  | **Removida** (sem arte)                                                                                                                                                                                                 |
| Métricas/certificações reais não aparecem                      | provável falha de proxy/CORS/env no dev                                                                                          | **Código** (diagnóstico + estado de erro visível em dev)                                                                                                                                                                |
| Depoimentos/avaliações (marquee hero)                          |                                                                                                                                  | **Arte nova** (item 6) + **app** (API, tela de avaliação, moderação)                                                                                                                                                    |
| Multi-idioma (pt-BR, en, es)                                   |                                                                                                                                  | **Código** + arte do seletor (item 7)                                                                                                                                                                                   |

## 2. Header HUD v3 — `v3/header/`

Substituir a moldura atual (“fundo sem sentido”). A placa deve ser **discreta e limpa**, parecer uma barra de status de console portátil, não um painel decorativo.

- `hud-plate.png` — 9-slice 96×96 (inset 12), cream `#fdf3e3`, contorno `#2f2a23`, 1 linha de pixels de brilho no topo, sem ornamentos, sem tomada. Bordas repetíveis.

```
Pixel-art 9-slice UI plate for a game status bar, 96x96, cream fill #fdf3e3, 2px dark ink outline #2f2a23, one-pixel highlight line along the top inner edge, one-pixel lavender shadow line along the bottom inner edge, tiny notched corners, perfectly tileable edges, no ornaments, no text, transparent background, clean flat pixel art.
```

- `nav-icons.png` — **uma folha**, 6 ícones × 2 estados (idle, hover) = 12 células de 48×48, linha 1 idle, linha 2 hover (hover = mais brilho + 1px de salto). Ícones: **certificações** (troféu com fita), **recursos** (cartucho/grade de 4 quadrados), **arena** (espadas cruzadas), **ranking** (pódio/coroa), **depoimentos** (balão com estrela), **idioma** (globo). Mesmo traço, paleta roxo/laranja/azul do app.

```
Pixel-art icon sprite sheet, 6 columns x 2 rows of 48x48 cells, transparent background. Columns left to right: trophy with ribbon, game cartridge, crossed swords, podium with crown, speech bubble with a star, globe. Row 1 idle, row 2 hover (slightly brighter, 1px higher, tiny sparkle). Ink outline #2f2a23, palette lavender #8b6bd6, orange #f08a24, sky blue #4cc3ff, cream #fdf3e3. No text, consistent stroke weight.
```

- `nav-icon-glow.png` — 1 frame 64×64, anel de brilho pontilhado para o item ativo.
- `xp-bar-complete.png` — sheet 6 frames de 192×32: a barra cheia piscando em dourado com estrelinhas (estado “jornada completa”).
- `xp-trophy.png` — sheet 6 frames de 48×48: troféu pequeno que aparece ao fim da barra, brilhando.

```
Pixel-art sprite sheet, 6 frames in one row, each 48x48, transparent background: a small golden trophy cup with a cloud emblem, idle shine cycling (a white glint travels across it), tiny sparkles around. Ink outline #2f2a23.
```

## 3. Fundos contínuos entre capítulos — `v3/world/`

Objetivo: a página parecer **um mundo só**, sem faixas/divisórias entre capítulos (como a transição do capítulo 2 para o 3 no vídeo, que ficou boa).

Cada fundo: **1920×1400, opaco, repetível na vertical**, e a **borda inferior de `world-N` precisa ser idêntica à borda superior de `world-N+1`** (mesma linha de pixels, mesmas nuvens cortadas). Sem chão duro, sem moldura, sem texto.

- `world-1.png` céu alto + nuvens leves (hero → cap. 2). Transição para `world-2` via nuvens.
- `world-2.png` colinas e ilhas flutuantes distantes (cap. 2–3).
- `world-3.png` nuvens densas e crepúsculo lavanda (cap. 4–5).
- `world-4.png` céu tempestuoso roxo (arena).
- `world-5.png` nascer do sol dourado (ranking/certificação).
- `world-6.png` noite estrelada (footer), emendando com `footer-night-v2.png`.
- `world-seam-test.png` (não vai ao site): as 6 imagens empilhadas para eu conferir as emendas.

```
Seamless vertical pixel-art sky background, 1920x1400, opaque. Theme: {TEMA}. The top edge pixel row and the bottom edge pixel row must be easy to continue into the neighbouring images: clouds that are cut at the bottom edge must continue exactly at the top edge of the next image. No hard ground line, no frames, no UI, no text. Soft dithering between color bands, palette sky blue #4cc3ff -> lavender #b89cf0, cream clouds #fdf3e3 with lavender shading.
```

> Gere com a mesma semente/estilo; conferir emendas no `world-seam-test.png` antes de entregar.

## 4. Console de estudo v3 — `v3/console/`

- `console-xl.png` — **1280×720** (opaco nas bordas, transparente fora), console portátil grande **de frente**, destaque visual da página. A tela fica vazia (área preta 640×360 centralizada, cantos retos) para eu desenhar o preview em HTML; botões D-pad/A/B/Start desenhados; alto-falante; luz de energia.

```
Large pixel-art handheld game console seen straight from the front, 1280x720 canvas, transparent background. Chunky lavender #8b6bd6 body with cream #fdf3e3 highlights, a big empty black screen area of exactly 640x360 centered, D-pad on the left, A and B orange buttons on the right, Start/Select small pills below, speaker dots, a small green power light, a tiny cloud logo emblem (no text). Ink outline #2f2a23, hard pixel shading, no text.
```

- `console-led.png` — sheet 4 frames de 32×32: luz de energia piscando.
- `slot-tile.png` — sheet **3 estados** de 112×112 (normal, hover, selecionado), moldura de slot de cartucho com encaixe, interior vazio transparente (o ícone da feature entra por cima).
- `slot-group-label.png` — placa 9-slice 64×32 para os rótulos dos 4 grupos (estudar/competir/evoluir/comunidade).
- `cartridge-insert.png` — sheet 6 frames de 112×112: cartucho genérico sendo encaixado no console (entra, trava, brilha).
- `screen-scanlines.png` — overlay 640×360, scanlines + vinheta 30% de opacidade, tileável.

## 5. Arena v3 — `v3/arena/`

O boss precisa **ocupar a cena** (≥ 60% da altura da seção) e **encolher conforme perde vida** (isso é escala por código, mas precisa de arte nítida em tamanho grande). Cenário com mais elementos para a luta.

- `boss-xl-idle.png` — sheet 8 frames de **384×384** (versão grande do chefão de tempestade existente, mesmo design e paleta de `v2/arena/boss-idle.png`), loop flutuante.
- `boss-xl-hit.png` — 4 frames 384×384 (flash branco → recuo).
- `boss-xl-attack.png` — 8 frames 384×384 (carrega o raio e dispara).
- `boss-xl-defeat.png` — 10 frames 384×384 (racha, dissolve em nuvens e faíscas).
- `boss-phase2.png` — 6 frames 384×384: aura vermelha/enraivecido (usado abaixo de 50% de vida).
- `arena-stage-bg.png` — 1920×1080 opaco: arena flutuante, plataforma de pedra no chão, relâmpagos ao fundo, colunas quebradas; sem boss e sem personagem; céu compatível com `world-4`.
- `arena-platform.png` — 640×160 transparente: plataforma do Nimbo.
- `nimbo-bolt.png` — sheet 6 frames 64×64: projétil de energia do Nimbo (laranja/amarelo, cauda).
- `minion-cloud.png` — sheet 6 frames 96×96: nuvenzinha de tempestade (idle) e `minion-hit.png` 4 frames, `minion-defeat.png` 6 frames.
- `damage-digits.png` — 10 dígitos 0–9 de 16×24 + `crit-star.png` (48×48) para números de dano flutuantes.
- `combo-frame.png` — placa 9-slice 64×48 para o contador de combo.
- `boss-nameplate.png` — placa 9-slice 96×48 para o nome do boss e fase.
- `hpbar-v3-frame.png` + `hpbar-v3-fill.png` (vermelho→laranja) — barra larga 480×40.
- `loot-drop.png` — sheet 8 frames 64×64: moeda/gema pulando ao derrotar.

```
Pixel-art sprite sheet, {N} frames in one row, each frame 384x384, transparent background: the giant storm-cloud boss from the reference (purple-black thunderhead with a glowing orange star core and angry eyes), {ANIMAÇÃO}. Same design and palette as the reference, bolder shapes for large display, ink outline #2f2a23, no text, no shadow on the ground.
```

## 6. Depoimentos / avaliações — `v3/reviews/`

Marquee horizontal infinito com cartões de avaliações reais (texto, nome, nota, avatar), em duas faixas que correm em sentidos opostos; botão “Escrever avaliação”.

- `review-card.png` — 9-slice 96×96 (inset 16), cartão cream com cauda de balão no canto inferior esquerdo e canto superior decorado com aspas; interior liso.
- `review-card-pinned.png` — variante dourada (avaliação em destaque).
- `stars.png` — sheet 3 frames de 24×24: estrela cheia, meia, vazia (+ `stars-pop.png` 6 frames: estrela acendendo, para o input de nota).
- `quote-marks.png` — 2 frames 32×32: abre/fecha aspas.
- `avatar-frame.png` — moldura 72×72 (moldura de retrato com cantos), interior transparente; `avatar-fallback-1..4.png` — 4 retratos 64×64 de nuvenzinhas/criaturas pixel (não humanos) para quem não tem foto.
- `verified-badge.png` — 24×24, selo de “usuário real do app”.
- `quill.png` — sheet 6 frames 48×48: pena escrevendo (ícone do botão “escrever avaliação”).
- `rail.png` — faixa 1920×192 tileável horizontalmente: “trilho” de nuvens atrás dos cartões do marquee (2 variantes: `rail-a`, `rail-b`).
- `empty-chest.png` — 160×160: baú aberto vazio (estado “seja o primeiro a avaliar”).
- `nimbo-reading-reviews.png` — sheet 8 frames 128×128 (padrão de âncora do Nimbo): lê um bilhete e sorri.

```
Pixel-art 9-slice speech-card frame, 96x96, cream fill #fdf3e3, 2px ink outline #2f2a23, a small speech-bubble tail at the bottom-left corner, a tiny lavender quotation-mark ornament in the top-left corner, otherwise clean flat interior, transparent outside, no text.
```

## 7. Idioma — `v3/i18n/`

- `flags.png` — sheet 3 células 32×24: **pt-BR**, **EN**, **ES** em pixel art estilizado (bandeiras simplificadas, não precisa ser exata, sem texto).
- `lang-switch-frame.png` — 9-slice 64×64 do menu de idiomas (aberto/fechado).
- `lang-toggle.png` — sheet 3 frames 48×48: o globo girando ao trocar de idioma.

## 8. Extras de qualidade de vida

- `v3/nimbo/nimbo-shadow.png` — 128×32: sombra elíptica pixel (para o Nimbo fixo no scrolltelling, evitar sombra por CSS borrada).
- `v3/ui/focus-ring.png` — 9-slice 32×32 anel de foco em pixel art (acessibilidade, laranja).
- `v3/ui/scroll-hint.png` — sheet 6 frames 32×48: seta/mouse indicando rolar (hero).
- `v3/loading/fade-clouds.png` — 1920×1080 transparente: véu de nuvens em dithering **com alfa suave** (para o fade inicial; substitui o corte seco).

## 9. Ordem de geração sugerida

1. Item 3 (`world-*`) — muda a percepção de continuidade da página inteira.
2. Item 2 (header), item 4 (console).
3. Item 5 (arena), item 6 (depoimentos).
4. Itens 7 e 8.

## 10. Palavras-chave de referência (Pinterest)

`pixel art sky parallax seamless`, `pixel art handheld console front view`, `pixel art game HUD status bar`, `pixel art boss battle arena stage`, `pixel art storm cloud boss`, `pixel art speech bubble card ui`, `pixel art star rating ui`, `pixel art language flag icons`, `pixel art nav icons set 48px`, `pixel art loot drop animation`, `pixel art damage numbers font`.

## 11. Checklist de entrega

- [ ] PNGs com nomes acima em `v3/<pasta>/`, fundo transparente (exceto `world-*`, `arena-stage-bg`).
- [ ] Sheets de 1 linha, frame com tamanho exato indicado, **largura total = frame × colunas**, sem frame vazio.
- [ ] `world-seam-test.png` conferido (emendas invisíveis).
- [ ] Manifesto atualizado (`dimensões`, `frames`, `colunas`, `loop`, `duração`).
