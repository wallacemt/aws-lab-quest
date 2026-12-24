# AWS Lab Quest — Lote de arte V9 ("Cloud Town", pixel art HD)

Contexto: a landing será refeita como uma história de um dia de estudo (amanhecer → noite) numa cidade nas nuvens chamada **Cloud Town**. Cada seção da página é UMA cena. As imagens são o conteúdo principal, então a qualidade, o alinhamento e a consistência entre elas importam mais do que a quantidade.

Referência de qualidade/estilo (descrita, não copiar): ruas e quartos em pixel art ricos em detalhe, com muitos personagens e objetos pequenos, luz quente, sombras suaves em blocos de pixel, composição horizontal larga. Aqui trocamos o cenário por uma cidade flutuante e o tema por estudo de nuvem/AWS.

---

## 1. FORMATO TÉCNICO (leia antes de gerar qualquer imagem)

### 1.1 "Pixel art HD": 8-bit sem ser grosseiro

O problema da V7 foi o pixel grande demais: ao reduzir, o navegador mistura os pixels e a arte vira borrão; ao ampliar, aparecem blocos enormes. Para evitar isso:

- **Pixel fino.** Cada "pixel de arte" deve ter cerca de **3 a 4 pixels reais** na imagem final. Ex.: numa imagem de 3840 px de largura, a grade lógica é ≈ **1100 a 1280 px de largura**. NÃO use grade lógica de 320 ou 480 px (blocos gigantes).
- **Pixels nítidos, sem anti-aliasing no contorno** dentro da grade lógica, mas **sem dithering ruidoso** e sem texturas granuladas. Degradês de céu feitos com 6 a 10 faixas de cor limpas, não com ruído.
- **Contornos**: 1 pixel lógico, em tom escuro da própria cor (não preto puro). Sem contorno grosso.
- **Paleta limitada por cena** (cerca de 32 a 48 cores), harmônica, saturação média, sem neon.
- **Sem blur, sem glow difuso, sem sombras suaves de CSS**: brilho = pixels mais claros em escada.
- **Sem texto, letras, números, logotipos, marcas d'água ou UI desenhada dentro das imagens.** Todo texto será HTML por cima. Placas, livros e telas devem ter só formas/riscos ilegíveis.
- Detalhes pequenos devem existir (personagens, plantas, objetos), mas **o assunto principal precisa ser legível quando a imagem for reduzida para 375 px de largura**.

### 1.2 Dimensões e arquivos

- Entregar em **PNG sem compressão com perda** (a conversão para WebP é nossa). Nome em minúsculas com hífen, exatamente como listado.
- **Panorâmicas** (hero, cenas largas): **3840 x 1632 px** (proporção ~21:9). Se o modelo não suportar, usar 2752 x 1168 ou maior, mantendo 21:9.
- **Cenas padrão**: **2752 x 1536 px** (16:9).
- **Retratos (mobile)**: **1680 x 2250 px** (3:4) ou **1440 x 2560 px** (9:16), conforme indicado.
- **Camadas transparentes** (parallax): PNG com **canal alfa real**, bordas nítidas, sem fundo branco/preto "queimado".
- **Tiles/faixas contínuas**: precisam ser **perfeitamente repetíveis na horizontal** (borda esquerda = borda direita).

### 1.3 Composição responsiva (importante)

Cada cena é usada recortada em telas diferentes (desktop largo e celular vertical). Portanto:

- Colocar o **assunto principal no centro, dentro de uma "zona segura" de 50% da largura** (25% a 75%). O resto é cenário que pode ser cortado no mobile.
- Deixar **espaço limpo de céu ou parede no topo (~25%)** para o título em HTML, sem detalhes finos nessa área.
- Linha de horizonte/chão em **~70-78% da altura**, sempre na mesma posição entre cenas do mesmo tipo, para a transição entre seções ficar contínua.
- **Cantos e bordas laterais** com cenário calmo (nuvens, paredes), sem personagens importantes cortados.
- Evitar elementos fundamentais nas bordas inferior e superior (podem ser cobertos por gradiente).

### 1.4 Continuidade entre cenas

A página é o mesmo dia passando. Todas as cenas compartilham: **o mesmo traço, a mesma espessura de contorno, o mesmo conjunto de personagens e a mesma paleta-base**, mudando só a **hora do dia**:

| Hora             | Cenas                                   | Céu / luz                                    |
| ---------------- | --------------------------------------- | -------------------------------------------- |
| Amanhecer        | hero-street, desk-dawn                  | lavanda → pêssego, sol baixo atrás           |
| Dia              | cloud-day, library-hall, arena-day      | azul-claro, nuvens creme, luz branca-amarela |
| Tarde            | podium-plaza, trophy-wall, notice-board | dourado e rosa                               |
| Entardecer/noite | dusk-cafe                               | roxo → azul-noite, estrelas, janelas acesas  |

- **Cor de sinal única: laranja #ff9900** (janela acesa, brilho em objetos que serão interativos, o item importante de cada cena). Usar com parcimônia, 1 a 3 pontos por cena.
- Fundo/cor base: lavanda, azul, creme e roxo-escuro (herdados da identidade atual).
- A **ponta superior e a inferior de cada cena devem ter cor próxima** à da cena vizinha (céu de baixo = céu de cima da próxima), para que o corte entre seções não seja perceptível.

### 1.5 Personagem

**Nimbo**: mascote nuvem branca-creme, rosto simples (dois olhos pretos, bochechas rosa), um raio laranja no topo da cabeça, pequena pelagem lilás na parte de baixo. Aparece pequeno em quase todas as cenas (≈ 6% da altura da imagem), fazendo algo diferente em cada uma. Também aparecem **cidadãos de Cloud Town**: pessoas de várias idades e estilos, e outras "nuvenzinhas" coloridas (variações do Nimbo com chapéu, óculos, mochila).

---

## 2. LISTA DE IMAGENS

Gere nesta ordem. Os prompts abaixo são independentes; copie o **BLOCO DE ESTILO** no início de cada um.

### BLOCO DE ESTILO (colar antes de cada prompt)

> High-detail pixel art illustration, fine pixel grid (each art pixel is about 3-4 real pixels), crisp hard edges, no blur, no noisy dithering, no film grain, no glow filters. 1-pixel dark-tone outlines (never pure black). Limited harmonious palette of about 40 colors, medium saturation, warm light, soft block-shaded shadows. Rich small details (people, plants, props) but a clearly readable main subject when scaled down. No text, no letters, no numbers, no logos, no signs with writing, no UI. Orange accent color #ff9900 used only for 1 to 3 small focal points. Recurring mascot: Nimbo, a small cream-white cloud character with two black dot eyes, pink cheeks, a tiny orange lightning bolt on top and lilac fluff at the bottom, drawn small (about 6% of image height).

---

### 01 `hero-street.png` — Panorâmica 3840x1632 (amanhecer)

**Uso:** hero. A "rua" de Cloud Town; cada loja vira um ponto interativo (hotspot) com link real do app.
**Prompt:** A wide panoramic main street of a floating cloud city at sunrise, seen frontally like a side-scrolling street. Seven narrow Victorian-style storefront buildings in a row, each with a distinct door/window theme but NO writing: (1) a bookshelf-filled library with tall arched windows, (2) a colosseum-style arena entrance with banner poles, (3) a trophy-and-podium shop with golden pedestals in the window, (4) a stationery/exam shop with scrolls and a stopwatch in the window, (5) an owl-themed mentor tower with a round window, (6) a flashcard shop with colorful cards fanned in the window, (7) a small post-office style box for reviews with a slot. Pavement in front, with about 16 small citizens (various ages, a dog, a cat, a courier on a bicycle, a kid on a skateboard) and 3 Nimbo-like cloud characters, evenly distributed. Sky lavender to peach with sparse pixel clouds, sun low in the center-right behind the middle building, soft pink light on facades. Clean empty sky in the top 25%. Ground line at 75% height. The central storefront (the library) has one window glowing orange #ff9900. Keep buildings evenly spaced with the main characters between 25% and 75% of the width.

### 02 `hero-street-mobile.png` — Retrato 1440x2560 (amanhecer)

**Uso:** hero no celular (mesma cena, recorte vertical).
**Prompt:** Same scene as hero-street but recomposed for a vertical 9:16 frame: a close view of 3 storefronts stacked as a block (library center, arena left, podium right) with a short pavement strip at the bottom, citizens and two Nimbos, sunrise sky in the upper 35% left empty for a title. Same palette, same style, same orange window.

### 03 `desk-dawn.png` — Retrato 1680x2250 (amanhecer)

**Uso:** ato "Manifesto" (o estudo solitário, antes do app).
**Prompt:** A cozy small bedroom at dawn in a cloud city: a wooden desk under a large bay window that shows a pixel-art cloud skyline of tiny floating houses and one tall tower, laptop open with a blank glowing white screen, coffee cup with steam, scattered loose paper sheets and an open notebook, a desk lamp, a small plant, bookshelf on the left with colored spines, a bed with a patchwork quilt on the right, string lights, a cat asleep on the windowsill, Nimbo sitting on the laptop looking at the papers. Sticky notes on the window with colored scribbles (no text). Warm peach light from the window. Mood: a bit messy, lonely, about to begin. Clean wall area at the top 20%.

### 04 `cloud-day.png` — Cena 2752x1536 (dia)

**Uso:** ato "Números". Palco limpo para números gigantes em HTML.
**Prompt:** A bright open daytime sky scene in a cloud city: layered pixel clouds in cream and soft blue, a few small floating islands with tiny houses, trees and waterfalls far away on the left and right edges, a single wide flat cloud platform in the lower center at 75% height where Nimbo and two citizens stand looking up. Large calm empty sky in the middle (50% width, 60% height) with no detail, for overlaid numbers. Light is soft white-yellow. A tiny orange pennant flag on one island.

### 05 `library-hall.png` — Cena 2752x1536 (dia)

**Uso:** ato "O app em ação — Estudar".
**Prompt:** Interior of a grand floating library: tall curved bookshelves with colored spines, a central reading table with 3 citizens and Nimbo reading (one wearing glasses), a spiral ladder, hanging lanterns, big arched windows showing clouds, floating open books with tiny sparkles, a globe, a map table. Wood and lavender stone, daylight through windows. A single orange glowing book on the center table. Main subject (the table group) inside the central 50%. Ceiling area calm at the top 20%.

### 06 `arena-day.png` — Cena 2752x1536 (dia)

**Uso:** ato "O app em ação — Competir".
**Prompt:** A circular open-air colosseum on a floating island, front view: stone arches, banners in lavender and orange, crowd of tiny cloud characters on the stands, in the center a large friendly "storm cloud boss" (dark purple cloud with angry eyes and small lightning bolts) hovering above the sand floor, and Nimbo facing it with a small shield. Sky behind is blue with clouds. Boss is the focal point in the central 50%, with an empty area above it for a UI bar overlay. One orange lightning bolt accent.

### 07 `podium-plaza.png` — Cena 2752x1536 (tarde)

**Uso:** ato "O app em ação — Evoluir" (ranking).
**Prompt:** A golden-hour plaza with a three-step stone podium in the center (middle step higher), three different cloud characters on it (gold, silver, bronze tinted), confetti pixels, citizens cheering, banner flags, a fountain and cobblestone floor, warm gold and pink light, floating islands behind. Podium inside the central 40%, empty sky above. The first-place cloud wears a small orange crown.

### 08 `trophy-wall.png` — Cena 2752x1536 (tarde) — **requisito especial de alinhamento**

**Uso:** mural de conquistas; medalhas reais (HTML) serão colocadas sobre cada nicho.
**Prompt:** A perfectly **frontal, flat orthographic** view of a grand wooden-and-stone trophy wall in a hall: exactly **12 identical empty round niches in a strict 4-columns x 3-rows grid**, evenly spaced, centered, each niche a circular recess with a subtle inner shadow and a small wooden shelf under it, ornate lavender stone frame and vines around the whole wall, a banner on each side, cloud-themed pillars. Warm golden-hour light. The niches must be **perfectly empty (no objects inside)**, mathematically aligned, occupying the central 60% width and 70% height, so overlay medals can be positioned by percentages. Nimbo sits small at the bottom center on the floor looking up.

### 09 `notice-board.png` — Cena 2752x1536 (tarde)

**Uso:** seção de depoimentos (mantida).
**Prompt:** A large wooden notice board in a village square at golden hour, front view, with pinned **empty paper notes** of different sizes and slight rotations (blank cream sheets with pin heads and washi tape, no writing), plenty of empty cork area in the center for overlaid review cards, a small post box with a slot at the bottom right, Nimbo on a ladder pinning a note, lanterns above, soft pink and gold sky behind. Keep the center 60% free of strong detail.

### 10 `dusk-cafe.png` — Cena 2752x1536 (entardecer/noite)

**Uso:** fechamento e CTA.
**Prompt:** A quiet cloud-city café terrace at dusk: purple to deep-blue sky with first stars and a crescent moon, string lights glowing warm, a small wooden table with two cups and an open laptop, Nimbo sitting on a chair with a tiny graduation cap, a cat on the floor, the city skyline of floating houses in the background with many windows lit, **one window glowing orange #ff9900** as the focal accent. Calm, emotional mood. Empty sky area at the top 30% for the closing headline and a clean flat ground area at the bottom 20% for a button.

### 11 `sky-layers.png` — 3 camadas transparentes, cada 3840x1200, PNG com alfa, **repetíveis na horizontal**

**Uso:** parallax entre as cenas.
**Entregar 3 arquivos:** `sky-far.png` (nuvens pequenas e esparsas, baixo contraste), `sky-mid.png` (nuvens médias em creme e lavanda), `sky-near.png` (nuvens grandes e alguns pequenos barcos/ilhas, mais contraste).
**Prompt:** A horizontal strip of pixel-art clouds only, transparent background, perfectly seamless left/right edge, same style as the scene set; far layer small and pale, mid layer medium cream and lavender, near layer large and bright with a few tiny floating islands. No sky color, only clouds on alpha.

### 12 `time-gradients.png` — Faixas de transição 3840x800, PNG, **repetíveis na horizontal**

**Uso:** emenda entre cenas de horários diferentes (sem corte seco).
**Entregar 4 arquivos:** `blend-dawn-day.png`, `blend-day-golden.png`, `blend-golden-dusk.png`, `blend-dusk-night.png`.
**Prompt:** A horizontal strip of pixel-art sky that transitions vertically from the colors of the first moment of the day (top) to the colors of the second (bottom), built with 8 to 10 clean color bands (no noise), with a row of soft pixel clouds along the middle line. Seamless left and right. Top row color must match the bottom row color of the scene before it and bottom row color must match the top of the next scene.

### 13 `icons-metrics.png` — 2048x512 (grade 8x2, cada ícone 256x256, fundo transparente)

**Uso:** ícones das métricas reais e dos atos.
**Ordem (esquerda p/ direita, linha 1 depois 2):** questões (pergaminho com ?), simulados (cronômetro), jogadores (grupo de nuvenzinhas), certificações (medalha-hexágono), XP (estrela), sequência/streak (chama), flashcards (cartas), mentor (coruja com capelo); linha 2: biblioteca (livro), arena (espadas), ranking (coroa), conquistas (troféu), nível (escudo), relâmpago (energia), baú (tesouro), portal (arco de pedra).
**Prompt:** 16 pixel-art icons on a transparent background, each centered in its own 256x256 cell with 24 px of padding, same fine pixel grid, 1-pixel dark outline, 3 to 4 tone shading, orange #ff9900 as the highlight on each. No text.

### 14 `nimbo-poses.png` — 2304x768 (grade 6x2, cada pose 384x384, fundo transparente)

**Uso:** o Nimbo guia nas cenas e no hero.
**Poses:** parado (blink), andando (2 quadros), apontando, comemorando (braços para cima), lendo, pensativo, dormindo, surpreso, acenando, segurando troféu.
**Prompt:** Sprite sheet of the mascot Nimbo in 12 poses on a transparent background, 384x384 cells, same fine pixel style, consistent proportions and colors across all frames, feet/base aligned on the same baseline in every cell.

---

## 3. CHECKLIST DE ACEITE (verificaremos todas as imagens assim)

1. Sem texto/letras/logos em nenhuma imagem.
2. Pixel fino (3-4 px reais por pixel de arte); ao reduzir para 375 px de largura o assunto continua legível.
3. Assunto principal dentro dos 50% centrais; topo limpo (~25%) onde pedido; horizonte em ~75%.
4. Paleta e personagens coerentes entre as 10 cenas; só a hora do dia muda.
5. Camadas e faixas contínuas realmente repetem sem emenda visível.
6. `trophy-wall` com 12 nichos **vazios e exatamente alinhados** em 4x3.
7. Laranja #ff9900 só em 1 a 3 pontos de foco por cena.
8. Dimensões e nomes de arquivo conforme esta lista, PNG sem perda.

## 4. Ordem de prioridade (se precisar gerar por partes)

1. `hero-street`, `hero-street-mobile`, `desk-dawn`, `dusk-cafe` (definem o estilo e o primeiro/último impacto)
2. `trophy-wall`, `notice-board`, `cloud-day`
3. `library-hall`, `arena-day`, `podium-plaza`
4. `sky-layers`, `time-gradients`, `icons-metrics`, `nimbo-poses`
