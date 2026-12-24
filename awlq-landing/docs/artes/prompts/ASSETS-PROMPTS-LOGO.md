# AWS Lab Quest — Refactor da logo (prompts + sistema de variações)

Objetivo: uma marca que diga em 1 segundo **o que é** (estudo para certificações AWS) e **como é** (um jogo: XP, níveis, missões), que combine com a nova direção Cloud Town (pixel art HD, lilás + noite + laranja de sinal) e que funcione de 16 px (favicon) a 1200 px (og-image), em claro e escuro, colorida e monocromática.

---

## 1. Diagnóstico da logo atual (`public/logo.png`, `public/icon.png`)

| O que existe                                                                                           | Problema                                                                                                                 |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| "AWS" enorme em branco + "QUEST" em ciano, um servidor roxo e uma nuvem pequena no meio                | A palavra que mais aparece é **AWS**, que é marca da Amazon, não o nosso nome. O nome real ("Lab Quest") nem aparece.    |
| Ciano `#29b6f6`, branco, roxo                                                                          | O ciano não existe na paleta Cloud Town (lilás, noite, creme, laranja `#ff9900`). A logo fica "de fora" das telas novas. |
| Servidor/console no centro                                                                             | Lê como "hardware/rede", não como "estudo + jogo". Não conversa com o Nimbo, que virou o rosto do produto.               |
| Um único arquivo raster 192/500 px, com texto embutido                                                 | Não há símbolo isolado, versão horizontal, monocromática nem SVG. Em 16–32 px vira borrão.                               |
| Nomes inconsistentes no projeto: "AWS Quest" (title da página), "AWS Lab Quest" (README), "AWLQ" (nav) | O usuário não sabe qual é o nome.                                                                                        |

> **Decisão de nome (escolha antes de gerar, recomendação em negrito):**
> **Nome de marca: "Lab Quest"**; descritor: "para certificações AWS" / "for AWS certifications"; sigla curta só em espaços mínimos: "LQ".
> Motivo: "AWS" como parte principal do logotipo conflita com as diretrizes de marca da Amazon (uso nominativo é permitido no texto: "for AWS", mas não como se fosse o nome/logo do produto) e esconde a nossa identidade. O descritor mantém o SEO e a clareza. Se preferir manter "AWS Lab Quest" por extenso, aplique a mesma regra: "AWS" pequeno, como descritor, nunca dominante, e **nunca** usar o sorriso/logo da AWS dentro da nossa marca.
> Observação: o título do hero usa hoje a marca oficial da AWS inline (pedido anterior). Isso é uso nominativo editorial e pode ficar, mas não deve migrar para a logo.

---

## 2. Fundamentos da nova marca (vale para todos os prompts)

**Personalidade:** amigável, esperta, encorajadora; "jogo de estudo", não "jogo infantil" nem "corporativo".
**Ideia central:** _uma nuvem que sobe de nível._ A nuvem (cloud computing + Cloud Town + Nimbo) vira um **emblema de missão** (quest badge): nuvem + raio laranja (energia/XP) + marca de progresso (estrela, seta para cima ou barra de XP).

**Paleta (hex exatos, nada além):**
| Papel | Hex |
|---|---|
| Tinta/contorno | `#1d1233` |
| Noite (fundo escuro) | `#120a2a` / `#241446` |
| Lilás principal | `#c9a7f0` |
| Lilás escuro (sombra) | `#7a4fc2` |
| Creme (corpo da nuvem, texto sobre escuro) | `#fff6e6` |
| Sinal (raio/XP, só 1 elemento) | `#ff9900` |
| Laranja escuro (sombra do sinal) | `#b34a00` |

**Tipografia do logotipo:** letras **pixel construídas em grade** (não uma fonte pronta), blocadas, legíveis, com cantos em degrau de 1 pixel lógico; altura de x generosa; "Lab" e "Quest" podem ter pesos ou cores diferentes. Referência de leitura: a família Press Start 2P usada no app, porém mais larga e mais limpa (menos ruído interno). Descritor em sans neutra (Nunito Sans Bold/ExtraBold) caixa alta, tracking +8%.

**Duas famílias de arquivos (pedir as duas):**

1. **Pixel (grade exata)** — o símbolo desenhado numa grade de **32×32** (símbolo) e o logotipo em grade de altura **12 px lógicos**. Cada pixel lógico é um quadrado perfeito; sem anti-aliasing, sem gradiente, sem dithering. Isso permite converter para **SVG perfeito** (cada pixel = `<rect>`), e escalar a qualquer tamanho sem borrar.
2. **HD (vetorial suave)** — a mesma forma redesenhada com curvas suaves, para tamanhos grandes (og-image, materiais impressos) e para quando o pixel ficar "infantil" demais. Contorno 1 unidade, formas chapadas, no máximo 2 tons por cor.

**Regras que nunca mudam:** fundo transparente (PNG com alfa real); sem texto além do nome/descritor; sem sombra projetada difusa, glow, brilho 3D, bevel ou textura; laranja só no raio/XP; contraste do contorno `#1d1233` sobre claro e creme `#fff6e6` sobre escuro; o símbolo precisa funcionar **sem** o texto.

---

## 3. Explorações (gerar 3 direções, escolher 1 antes das variações)

Gere 4 opções de cada direção no formato **símbolo isolado 1024×1024, fundo transparente, pixel grid 32×32 ampliado ×32**.

### Direção A — "Nimbo Badge" (recomendada)

> Pixel art logo symbol on a 32x32 grid, scaled 32x with perfectly square pixels, transparent background. A cute round cloud mascot face (two black dot eyes, small pink cheeks) seen from the front, with a bold orange (#ff9900) lightning bolt on top of its head like a crest. The cloud sits inside a rounded shield-shaped quest badge outline in deep ink (#1d1233), badge fill lilac (#c9a7f0) with darker lilac (#7a4fc2) bottom shadow, cloud body cream (#fff6e6). A tiny three-step "level up" notch on the badge bottom. Flat colours only, 1-pixel ink outline, no gradients, no anti-aliasing, no text, centered with 2-pixel safe margin. Friendly, clever, game-like, readable at 16x16.

### Direção B — "Cloud Level-Up"

> Pixel art logo symbol, 32x32 grid scaled 32x, transparent background. A chunky cloud silhouette in cream (#fff6e6) with ink outline (#1d1233) and lilac (#c9a7f0 / #7a4fc2) underside, with an orange (#ff9900) upward arrow / XP bar cutting through the cloud from bottom-left to top-right, like a level-up icon. No face. Minimal, iconic, strong silhouette, readable at 16 px. Flat colours, no gradients, no text.

### Direção C — Monograma "LQ"

> Pixel art monogram logo, 32x32 grid scaled 32x, transparent background. The letters "L" and "Q" built from square pixels and interlocked so that the counter of the Q forms a small cloud; the tail of the Q is an orange (#ff9900) lightning bolt. Ink (#1d1233) letters with lilac (#c9a7f0) inner fill, cream (#fff6e6) highlight. Bold, compact, game-console feel, readable at 16 px. Flat colours, no gradients, no other text.

**Critérios de escolha:** silhueta reconhecível a 16 px (teste reduzindo); entende-se "nuvem + jogo/progresso" sem legenda; combina com o Nimbo das cenas V9; o laranja aparece em 1 elemento só.

---

## 4. Variações a entregar (da direção escolhida)

Nomeie exatamente assim. Para cada item, entregar **PNG pixel** (grade exata, alfa) e **PNG HD** (vetorial suave, alfa); depois eu vetorizo/gero os SVGs (ver §5).

| #   | Arquivo                | Conteúdo                                                                                                                                                                    | Tamanho do PNG                | Uso                           |
| --- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------- |
| 1   | `lq-symbol`            | Só o símbolo (emblema)                                                                                                                                                      | 1024×1024                     | avatar, loader, app icon base |
| 2   | `lq-lockup-horizontal` | Símbolo à esquerda + "Lab Quest" à direita + descritor "FOR AWS CERTIFICATIONS" pequeno embaixo do nome                                                                     | 2400×800                      | nav, header, e-mail           |
| 3   | `lq-lockup-stacked`    | Símbolo em cima, "Lab Quest" embaixo, descritor menor abaixo                                                                                                                | 1600×1600                     | splash, loading, og, redes    |
| 4   | `lq-wordmark`          | Só "Lab Quest" (sem símbolo), com o raio laranja substituindo um detalhe de letra (ex.: o pingo/corte do "Q")                                                               | 2400×600                      | rodapé, textos, assinatura    |
| 5   | `lq-app-icon`          | Símbolo dentro de um quadrado com cantos arredondados (raio 22%), fundo noite `#241446` com leve gradiente em faixas pixel para `#120a2a`, símbolo ocupando 64%             | 1024×1024 (sem transparência) | PWA, apple-touch, Android     |
| 6   | `lq-favicon`           | Símbolo SIMPLIFICADO redesenhado para 16×16 e 32×32 (não reduzido: redesenhado pixel a pixel, só silhueta + raio)                                                           | 16×16, 32×32, 48×48           | favicon.ico                   |
| 7   | `lq-mono-dark`         | Lockup horizontal e símbolo em 1 cor `#1d1233` (formas internas recortadas/vazadas, sem cinzas)                                                                             | iguais a 1/2                  | fundos claros, impressão      |
| 8   | `lq-mono-light`        | Idem em `#fff6e6`                                                                                                                                                           | iguais a 1/2                  | fundos escuros, sobre cenas   |
| 9   | `lq-mono-signal`       | Símbolo em 1 cor `#ff9900`                                                                                                                                                  | 1024×1024                     | selos, estados especiais      |
| 10  | `lq-on-dark`           | Lockup horizontal colorido ajustado para fundo noite (contornos externos em creme em vez de tinta)                                                                          | 2400×800                      | nav escuro, footer, loader    |
| 11  | `lq-og`                | Composição social 1200×630: fundo céu Cloud Town (lilás → pêssego em faixas), lockup empilhado à esquerda, Nimbo à direita, tagline "Estude para certificações AWS jogando" | 1200×630                      | og-image / Twitter card       |
| 12  | `lq-loader-mark`       | Símbolo em 3 quadros (raio apagado → aceso → aceso com 2 faíscas) em sprite horizontal                                                                                      | 3072×1024 (3×1024)            | animação do loading/CTA       |

**Prompt-base de variação (adapte por item):**

> Using the approved [Direção X] symbol exactly as designed (same pixels, same colours), create [descrição do item]. Wordmark "Lab Quest" built from square pixels on a 12-pixel-high logical grid, ink (#1d1233) outline, "Lab" in lilac (#7a4fc2) and "Quest" in ink (#1d1233) [ou cream sobre escuro], wide letterforms, 1-pixel stepped corners, optical spacing. Descriptor "FOR AWS CERTIFICATIONS" in a clean bold geometric sans, uppercase, +8% tracking, ink at 70%, height 35% of the wordmark cap height. Transparent background, flat colours only, no gradients, no shadow, no glow, no extra text, generous clear space.

---

## 5. SVG (como obter versões vetoriais reais)

Modelos de imagem entregam raster; o SVG sai assim:

- **Pixel**: a partir dos PNGs de grade exata, eu converto cada pixel lógico em `<rect>` (ou paths mesclados por cor) com um script — resultado nítido em qualquer escala. Por isso a grade precisa ser exata (pixels quadrados, sem anti-aliasing, sem cores intermediárias).
- **HD**: vetorizar (ex.: Illustrator Image Trace / Vectorizer, modo "cores limitadas" com a paleta exata) e limpar nós. Entregar com `viewBox`, sem `width/height` fixos, cores como `fill` hex (para a versão mono, `currentColor`).
- Arquivos SVG esperados: `lq-symbol.svg`, `lq-lockup-horizontal.svg`, `lq-lockup-stacked.svg`, `lq-wordmark.svg`, `lq-mono.svg` (com `currentColor`), `lq-favicon.svg`.

---

## 6. Regras de uso (para o guia de marca)

- **Área de respiro:** em volta da marca, no mínimo a altura do raio laranja em todos os lados.
- **Tamanhos mínimos:** símbolo 16 px (usar `lq-favicon`), lockup horizontal 120 px de largura, wordmark 96 px.
- **Fundos:** colorido em creme/lilás claro; `lq-on-dark` ou `lq-mono-light` sobre noite e sobre cenas; nunca colorido sobre cena movimentada sem painel/scrim.
- **Não fazer:** esticar, girar, trocar cores, contorno extra, sombra, colocar "AWS" maior que "Lab Quest", usar o sorriso/logo oficial da AWS dentro da marca, recolorir o raio de outra cor.

---

## 7. Onde cada variação entra no app/landing (após aprovação)

| Lugar                                          | Variação                                                                           |
| ---------------------------------------------- | ---------------------------------------------------------------------------------- |
| Nav da landing (pílula escura)                 | `lq-on-dark` horizontal (≥ 28 px de altura) ou `lq-symbol` + wordmark HTML         |
| Loader (Cloud Town)                            | `lq-loader-mark` ao lado do "CLOUD TOWN" (ou substituindo o rótulo)                |
| Footer / fechamento                            | `lq-lockup-stacked` em `lq-mono-light`                                             |
| Favicon / PWA / apple-touch                    | `lq-favicon`, `lq-app-icon`                                                        |
| og-image                                       | `lq-og`                                                                            |
| App (`awlq-app/public`: logo, ícones, e-mails) | mesmas peças, substituindo `logo.png`, `icon.png`, `android-chrome-*`, `favicon-*` |
| `<title>` e metadados                          | unificar o nome escolhido ("Lab Quest — estude para certificações AWS jogando")    |

---

## 8. Checklist de aceite

- [ ] Nome decidido e consistente em todas as peças (Lab Quest + descritor, ou AWS Lab Quest com "AWS" como descritor pequeno).
- [ ] Símbolo legível a 16 px (favicon redesenhado, não reduzido).
- [ ] Só cores da paleta; laranja em 1 elemento.
- [ ] Versões pixel com grade exata (pixels quadrados, zero anti-aliasing) para virar SVG.
- [ ] Mono escuro, mono claro e mono laranja sem cinzas/semitons.
- [ ] Fundo transparente real (exceto app-icon e og).
- [ ] Nenhum uso da marca oficial AWS dentro da logo.

Onde salvar: `cloud-town-v9-assets/06-logo/` com subpastas `pixel/`, `hd/` e (se o modelo conseguir) `svg/`.
