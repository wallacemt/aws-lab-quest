# AWS Quest — Assets V4 (cenas inteiras: arena, CTA final, footer, loading, console)

Complementa V1, V2 e V3 (**nada do que já existe precisa ser refeito**). Todos os prompts usam o **Bloco de estilo + negative prompt da seção 1 do `ASSETS-PROMPTS.md`** e as regras do item 0 do V2: referências `mascot-idle.png` + `hero-near.png`, sem texto, sem logos AWS, nearest-neighbor, entrega em `awlq-landing/public/art/v4/<pasta>/` e registro no `manifest.json` (mesmo formato do V3: `arquivo`, `largura`, `altura`, `columns`, `rows`, `frame_width`, `frame_height`, `alpha`, `sha256`).

> Motivo do lote: na E3 a landing passou a montar cenas de **tela cheia** (arena, CTA, footer, loading). Hoje elas são composições de peças antigas e ficam pobres ou sofrem corte. Estas artes foram pensadas **inteiras, sem precisar de corte** em 16:9 (1920×1080) e em retrato (mobile). Quem não tiver o V4 continua funcionando com o fallback atual.

## Regras comuns

- Composição **segura**: elementos importantes a ≥ 8% das bordas (nada encostando nem cortado pelo enquadramento).
- Bordas superior/inferior dos fundos seguem o céu/nuvens do mundo vizinho para emendar sem divisão (mesma técnica do `world-N` do V3: faixa de 96 px idêntica).
- Cenas opacas: `alpha=false`. Peças soltas: alfa binário (exceto brilho/véu).
- Sem texto dentro das artes (títulos, CTAs e números são HTML).

## 1. Arena em tela cheia — `v4/arena/`

| Arquivo                                   | Tamanho                    | Observação                                                                                                                                                                                                                                                                                |
| ----------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `arena-stage-16x9.png`                    | 1920×1080                  | Palco de tempestade completo: céu com relâmpagos no terço superior (livre para o HUD do boss), duas colunas **inteiras** a 10% das laterais, arena circular de pedra no terço inferior, **centro livre** para boss de 384–576 px, chão livre embaixo para painel. Topo emenda no mundo 4. |
| `arena-stage-portrait.png`                | 768×1344                   | Versão retrato: mesma cena recomposta (colunas inteiras, boss ao centro, chão livre no terço inferior).                                                                                                                                                                                   |
| `arena-foreground.png`                    | 1920×360                   | Camada de primeiro plano com alfa: pedras, ervas e névoa que cobrem a base do palco, dando profundidade (sobrepõe os pés dos personagens).                                                                                                                                                |
| `arena-flash-1.png` … `arena-flash-4.png` | 1920×1080 cada, alfa suave | Flashes de relâmpago translúcidos para piscar sobre o palco.                                                                                                                                                                                                                              |

```
Pixel-art battle stage, 16:9, a stormy purple sky with branching lightning in the upper third, two intact ancient stone columns wrapped in vines at 10% from each side, a circular cracked stone arena in the lower third with a calm empty center, soft mist, deep violet #3d1a78 and lavender #8b6bd6 palette with sky-blue #4cc3ff accents, dark ink outlines #2f2a23, no characters, no text, no logos, everything fully inside the frame, clean pixel art.
```

## 2. CTA final — `v4/cta/`

O CTA deve ser o clímax: o jogador "chegou". Cena grande, alegre, com o Nimbo coroado.

| Arquivo                  | Tamanho                  | Observação                                                                                                                                                                                                                                                                                                        |
| ------------------------ | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cta-scene-16x9.png`     | 1920×1080                | Ilha celestial ao entardecer (laranja `#ffb454` → rosa → lavanda), pódio de pedra no centro com degrau livre para o Nimbo, **portal** brilhante à direita, **baú aberto** transbordando moedas e estrelas à esquerda, fogos de artifício e confete no céu, nuvens baixas. Centro-superior livre para título HTML. |
| `cta-scene-portrait.png` | 768×1344                 | Versão retrato com o mesmo conteúdo empilhado.                                                                                                                                                                                                                                                                    |
| `cta-nimbo-crowned.png`  | sheet 8×1 de 192×192     | Nimbo com coroa comemorando (pulo + braços). Âncora (96,180). Loop.                                                                                                                                                                                                                                               |
| `cta-confetti-loop.png`  | sheet 8×1 de 256×256     | Confete/estrelinhas em loop sobre a cena, alfa.                                                                                                                                                                                                                                                                   |
| `cta-button-frame.png`   | 9-slice 96×96 (inset 16) | Moldura do botão primário: dourado `#f4b73f`, contorno `#2f2a23`, sombra dura de 4 px, cantos chanfrados; estados em `cta-button-states.png` (3 células 96×96: normal, hover, pressionado).                                                                                                                       |

```
Pixel-art celebratory sky island at sunset, 16:9, warm orange #ffb454 to pink to lavender sky, a stone podium in the center with a free top step, a glowing portal on the right, an open treasure chest spilling coins and stars on the left, fireworks and confetti in the sky, low clouds at the bottom, calm empty area in the upper center for a title, dark ink outlines #2f2a23, no characters, no text, no logos, everything inside the frame.
```

## 3. Footer "fim de jornada" — `v4/footer/`

| Arquivo                     | Tamanho                    | Observação                                                                                                                                                                                                                              |
| --------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `footer-night-16x9.png`     | 1920×540                   | Clareira noturna, céu estrelado com lua, ilhas pequenas **inteiras** nas laterais com luzes quentes, centro calmo para o Nimbo dormindo. Topo com nuvens que emendam no CTA (96 px idênticos ao fundo do CTA). Sem faixa opaca na base. |
| `footer-night-portrait.png` | 768×640                    | Versão retrato.                                                                                                                                                                                                                         |
| `nimbo-sleeping.png`        | sheet 6×1 de 128×128       | Nimbo dormindo sobre uma nuvem, "Z" subindo. Âncora (64,116). Loop lento.                                                                                                                                                               |
| `footer-stars-twinkle.png`  | sheet 4×1 de 192×192, alfa | Estrelas piscando para sobrepor ao céu.                                                                                                                                                                                                 |
| `footer-portal-set.png`     | sheet 5×1 de 96×96         | Cinco portais pequenos (conta, login, registro de mudanças, GitHub, privacidade) com ícones próprios, **inteiros** na célula.                                                                                                           |

```
Pixel-art night clearing, 1920x540, starry sky with a moon, small floating islands fully visible on the left and right with warm window lights, calm empty center, soft cloud edge at the top that fades into pale lavender, no opaque band at the bottom, deep indigo #1c0f3d and violet palette, dark ink outlines, no characters, no text, no logos.
```

## 4. Loading de tela cheia — `v4/loading/`

| Arquivo                     | Tamanho              | Observação                                                                                                                      |
| --------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `loading-sky-16x9.png`      | 1920×1080            | Céu diurno com ilhas e nuvens, **preenchendo todo o quadro sem margem lateral**; centro-inferior livre para a caixa de diálogo. |
| `loading-sky-portrait.png`  | 768×1344             | Versão retrato.                                                                                                                 |
| `loading-sky-ultrawide.png` | 2560×1080            | Para monitores largos, mesma paleta, ilhas distribuídas sem esticar.                                                            |
| `loading-nimbo-fly.png`     | sheet 8×1 de 128×128 | Nimbo voando em loop com cauda de vento. Âncora (64,116).                                                                       |

```
Pixel-art daytime sky scene, 16:9 full-bleed, floating islands with small server-tower buildings and waterfalls, big white-lavender clouds, a shining sun with soft rays, free center-bottom area for a dialog box, sky blue #4cc3ff to pale yellow palette, dark ink outlines #2f2a23, no characters, no text, no logos, no borders or letterbox bars, content reaches every edge.
```

## 5. Console e props de capítulo — `v4/console/` e `v4/story/`

| Arquivo                               | Tamanho                    | Observação                                                                                                                                                                                                                       |
| ------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `console/console-xl-screen-frame.png` | 1280×720                   | Console portátil lilás, mesmo enquadramento do `console-xl` do V3, com **tela vazia opaca e chanfro escuro** em x=320, y=180, 640×360 (interior em tom azul-petróleo escuro `#16283a`, não preto), alfa só no exterior do corpo. |
| `console/screen-bezel-glow.png`       | 640×360, alfa              | Reflexo suave de vidro e vinheta para sobrepor à tela (já com alfa embutido).                                                                                                                                                    |
| `story/trail-loop.png`                | 384×768, alfa              | Trilha de pedras lilás em S, **topo e base idênticos pixel a pixel** para repetir na vertical.                                                                                                                                   |
| `story/props-set.png`                 | sheet 6×1 de 192×192, alfa | Props inteiros e padronizados para os capítulos: cartucho, caderno/livros, cartas de flashcard (mão), baú fechado, baú aberto, bandeira com mastro. Cada prop **centralizado e inteiro** na célula, âncora na base.              |
| `story/flashcard.png`                 | sheet 4×1 de 256×192, alfa | Cartão de revisão: frente, virando (meio), verso, brilho de acerto. Interior liso para texto HTML.                                                                                                                               |

```
Pixel-art flashcard sprite sheet, 4 frames of 256x192, transparent background: a cream card with lavender border and a small star corner, front face blank for text, flipping mid-turn, back face blank with a lightbulb mark, then a success glow. Ink outline #2f2a23, fully inside each cell.
```

## Ordem de geração sugerida

1. Arena (item 1) — maior impacto no primeiro olhar.
2. CTA final (item 2) — converte cadastros.
3. Footer (item 3) e loading (item 4).
4. Console e props (item 5).

## Checklist ao entregar

- [ ] Nenhum elemento encostando nas bordas (margem ≥ 8%).
- [ ] Emendas topo/base idênticas nas cenas que se ligam (CTA ↔ footer, mundo 4 ↔ arena).
- [ ] Sheets com `largura = frame_width × colunas` e células sem sobra.
- [ ] Sem texto, logotipos ou marcas d'água.
- [ ] `manifest.json` atualizado com SHA-256.
- [ ] Peças de uma mesma cena com a mesma paleta e a mesma linha de contorno.
