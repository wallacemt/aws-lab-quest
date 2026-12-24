# AWS Quest — Assets da landing (prompts para IA de imagem)

Referência de experiência: **cofounder.co** — cena pixel-art grande e viva no hero, cartões flutuando "saindo" do notebook, texto ancorado no canto superior esquerdo, muito respiro. Aqui a cena conta a história do app: **estudar AWS como uma aventura retrô**.

## Decisões fechadas

- **Tema CLARO** (creme/azul-céu, combina com o app e com as analogias de nuvem). Cenas em **dia claro**; só o footer é entardecer/noite para dar contraste.
- **Mascote: uma NUVEM em pixel-art, bem carismática** (não humana). Nome de trabalho: **"Nimbo"**. Rosto simples (olhos grandes brilhantes, bochechas rosadas, sorriso pequeno), corpo de nuvem fofa, às vezes com um mini boné/óculos. Aparece no hero, na tela de loading e em estados de sucesso.
- A landing tem **tela de loading** enquanto consulta o app (usa o Nimbo).

Logo atual (`awlq-app/public/logo.png`): letras "AWS" brancas com contorno escuro, um console/cartucho roxo com uma nuvem, e "Quest" em azul-ciano. Tudo em pixel-art. Os assets abaixo devem parecer **do mesmo universo** da logo.

---

## 1. Bloco de estilo (cole no INÍCIO de todo prompt)

```
16-bit pixel art, crisp hard pixel edges, no anti-aliasing, no blur, limited
palette of ~24 colors, dithering allowed for gradients, bright cheerful daytime
retro-game atmosphere, cohesive with a purple console + cloud logo. Palette
anchors: sky blue #8fd3f4 / #5cccfc, cream #fff8ea, console purple #6b3fa0 and
lavender #b9a2e0, cyan #2bb6e8, AWS orange #ff9900 and #e06700, ink outline
#2f2a23, grass green #008f52. Clean readable silhouettes, charming and
friendly, light and airy, not dark, not grimdark.
```

**Negative prompt (quando a ferramenta aceitar):**
`photorealistic, 3d render, smooth gradients, anti-aliased edges, blurry, text, letters, watermark, logo, signature, jpeg artifacts, extra limbs, realistic humans, dark moody night scene`

**Regras gerais**

- Gere em **tamanho nativo pequeno e escale** (ex.: 480×270 → 2560×1440 com _nearest neighbor_) para os pixels ficarem grandes e nítidos. Se a IA gerar "pixel falso" (pixels de tamanhos diferentes), passe por um _pixelizer_ (ex.: Aseprite → Sprite > Canvas, ou pixelatorAI / "Unfake" ferramentas de snap-to-grid).
- Sem texto dentro das imagens (todo texto é HTML).
- **Não use logos oficiais da AWS** nos sprites de serviços. Peça "generic cloud server", "storage bucket", "lambda-like spark"; evita problema de marca.
- Fundo transparente onde a coluna "Alpha" diz **sim** (PNG/WebP com alpha).
- Entregue em **PNG**; eu converto para WebP no build.

---

## 2. Lista de elementos

Pasta de destino: `awlq-landing/public/art/`. Use exatamente estes nomes.

| #   | Arquivo                                           | Tamanho final                              | Alpha | Onde aparece                         |
| --- | ------------------------------------------------- | ------------------------------------------ | ----- | ------------------------------------ |
| 1   | `hero-sky.png`                                    | 2560×1440                                  | não   | Hero, camada 1 (fundo)               |
| 2   | `hero-clouds.png`                                 | 2560×720                                   | sim   | Hero, camada 2 (parallax lento)      |
| 3   | `hero-far.png`                                    | 2560×900                                   | sim   | Hero, camada 3                       |
| 4   | `hero-near.png`                                   | 2560×900                                   | sim   | Hero, camada 4                       |
| 5   | `hero-ground.png`                                 | 2560×500                                   | sim   | Hero, camada 5 (primeiro plano)      |
| 6a  | `mascot-idle.png`                                 | 4 frames de 128×128 (sprite sheet 512×128) | sim   | Hero, Nimbo parado/flutuando         |
| 6b  | `mascot-cheer.png`                                | 4 frames de 128×128 (512×128)              | sim   | Sucesso, métricas, CTA               |
| 6c  | `mascot-loading.png`                              | 6 frames de 128×128 (768×128)              | sim   | **Tela de loading**                  |
| 7   | `icons/*.png` (14)                                | 128×128 cada                               | sim   | Features                             |
| 8   | `stats/*.png` (4)                                 | 96×96 cada                                 | sim   | Cards de métricas                    |
| 9   | `journey-1.png`, `journey-2.png`, `journey-3.png` | 1200×900                                   | não   | Seção "como funciona"                |
| 10  | `arena-boss.png`                                  | 512×512                                    | sim   | Destaque da Arena                    |
| 11  | `collage-badges.png`                              | 1600×900                                   | sim   | Faixa de conquistas / colagem        |
| 12  | `divider-clouds.png`                              | 2560×200 (tile horizontal)                 | sim   | Transição entre seções               |
| 13  | `divider-grass.png`                               | 2560×160 (tile horizontal)                 | sim   | Transição entre seções               |
| 14  | `cta-sunrise.png`                                 | 2560×1000                                  | não   | CTA final                            |
| 15  | `footer-night.png`                                | 2560×600                                   | sim   | Fundo do footer (único bloco escuro) |
| 16  | `sprites/*.png` (8)                               | 64×64 cada                                 | sim   | Decoração flutuante                  |
| 17  | `texture-dither.png`                              | 64×64 (tile)                               | sim   | Textura sutil sobre cards            |
| 18  | `og-image.png`                                    | 1200×630                                   | não   | Compartilhamento (OG)                |

**Total: 18 itens (~45 arquivos individuais).** Logo vem do app (`awlq-app/public/logo.png`), não precisa gerar.

---

## 3. Prompts

> Sempre: **[Bloco de estilo]** + prompt do item. Formato de aspecto entre colchetes.

### 3.1 Hero em camadas (itens 1–5)

Gere as 5 camadas **na mesma cena**, uma após a outra, mantendo a mesma paleta. Se a IA não fizer camadas separadas, gere a cena inteira e recorte no Photopea/Aseprite.

**1. `hero-sky.png`** [16:9]

```
Pixel art bright daytime sky fading from soft sky blue #8fd3f4 at the top to
warm cream and pale peach at the horizon, a small friendly pixel sun in the
upper right, a few tiny distant birds, empty composition, no big objects, large
calm light area on the left third for headline text.
```

**2. `hero-clouds.png`** [32:9, fundo transparente]

```
Horizontal strip of fluffy pixel-art clouds in white, cream and soft lavender
with pale blue shading underneath, varied sizes, lots of empty space between
them, transparent background, seamless left-right edges.
```

**3. `hero-far.png`** [32:9, fundo transparente]

```
Distant pixel-art skyline of a "cloud computing valley": silhouettes of tall
server-rack towers with tiny windows, floating islands, thin antenna masts,
atmospheric haze in pale lavender-blue, low contrast, daytime, transparent
background, only the bottom half filled.
```

**4. `hero-near.png`** [32:9, fundo transparente]

```
Mid-ground pixel-art scene: stylized data-center buildings shaped like retro
game consoles and cartridges, cables like vines, small cyan and orange
indicator lights, a winding path, small trees, richer colors and more detail
than the far layer, bright daylight, transparent background.
```

**5. `hero-ground.png`** [32:9, fundo transparente]

```
Foreground pixel-art meadow strip: lush green grass tufts, tiny flowers in
orange and cyan, a few mossy rocks, a wooden signpost with blank planks,
darker green at the bottom edge, transparent background, seamless left-right
edges.
```

### 3.2 Mascote Nimbo — nuvem carismática (itens 6a, 6b, 6c)

> Gere **primeiro um frame de referência** (character sheet) e use-o como imagem de referência nos três prompts abaixo para o Nimbo ficar idêntico.

**Referência (não vai pro site, só para travar o design)** [1:1]

```
Pixel-art character design sheet of "Nimbo", an extremely charismatic cute cloud
mascot: fluffy white-cream cloud body with soft lavender-blue shading, big round
glossy eyes with white highlights, small pink blush cheeks, tiny happy smile,
two small stubby arms, a tiny orange AWS-style spark on top like a hair tuft.
Front view, 3/4 view and side view, ink outline #2f2a23, transparent background.
```

**6a. `mascot-idle.png`** [sprite sheet 4:1]

```
Pixel-art sprite sheet, 4 frames of an idle floating animation, 128x128 each,
side by side. Nimbo the cute cloud mascot (same design as the reference) gently
bobbing up and down, blinking on frame 3, tiny sparkle near it. Facing
three-quarter right. Transparent background, no ground shadow.
```

**6b. `mascot-cheer.png`** [sprite sheet 4:1]

```
Pixel-art sprite sheet, 4 frames, 128x128 each. Nimbo the cloud mascot
celebrating: eyes turn into happy arcs, arms up, small hop, confetti pixels and
a gold star popping out. Same design as the reference. Transparent background.
```

**6c. `mascot-loading.png`** [sprite sheet 6:1]

```
Pixel-art sprite sheet, 6 frames, 128x128 each, looping "loading" animation:
Nimbo the cloud mascot floating while a small orange lightning bolt and tiny
rain-drop pixels orbit around it, eyes looking up and around. Same design as
the reference. Seamless loop, transparent background.
```

> Dica para a tela de loading: o site mostra Nimbo + barra de XP pixel enchendo; a barra é HTML, não precisa gerar.

### 3.3 Ícones das features (item 7) — 128×128, transparente

Pedir **todos juntos como uma grade** mantém o estilo consistente (4×4), depois recortar.

```
Pixel-art icon set, 4x4 grid, each icon 128x128 on a transparent background,
thick dark ink outline #2f2a23, hard 2px offset shadow, consistent lighting
from top-left. Icons, left-to-right top-to-bottom:
1 stopwatch over an exam sheet (Simulado), 2 potion flask with a cloud (Lab),
3 magnifying glass over a checklist (Knowledge Check), 4 crossed swords with a
tiny dragon (Arena), 5 winding trail with flags (Trilhas), 6 treasure map with
a red X (Jornada), 7 circular arrows around a book (Revisão), 8 flip card with
a lightning bolt (Flashcards), 9 bookshelf with glowing book (Biblioteca),
10 wizard owl with a speech bubble (Mentor IA), 11 calendar with a star
(Quiz diário), 12 trophy with a calendar tab (Desafio semanal), 13 podium with
three steps and a crown (Leaderboard), 14 medal with ribbon (Conquistas).
```

Nomes: `simulado, lab, kc, arena, trilhas, jornada, revisao, flashcards, biblioteca, mentor, quiz-diario, desafio-semanal, leaderboard, conquistas`.

### 3.4 Ícones das métricas (item 8) — 96×96, transparente

```
Pixel-art icon set, 4 icons on a 2x2 grid, 96x96 each, transparent background,
thick ink outline, hard offset shadow: 1 glowing orange XP star, 2 scroll
with a question mark, 3 waving flag on a mountaintop, 4 golden certification
trophy with a cyan ribbon.
```

Nomes: `xp, questoes, missoes, certificacoes`.

### 3.5 Jornada em 3 cenas (item 9) [4:3, sem transparência]

**`journey-1.png` — Escolha a cert**

```
Pixel-art scene: a crossroads in a meadow with a big wooden signpost with
several blank round badge slots glowing, a fork of paths, soft bright morning light, cozy composition, empty area at the top
for a caption. A tiny Nimbo cloud mascot floats beside the signpost.
```

**`journey-2.png` — Jogue as missões**

```
Pixel-art scene: an interior of a cloud dungeon made of glowing server racks,
floating question-mark blocks like in a platformer, coins and XP stars in the
air, Nimbo the cloud mascot flying toward a glowing door, vibrant cyan and orange
lighting (this is the one indoor, darker scene).
```

**`journey-3.png` — Conquiste a certificação**

```
Pixel-art scene: a victory podium on a hilltop at sunrise, an empty golden
badge pedestal glowing, confetti pixels, fireworks in orange and cyan,
Nimbo the cloud mascot holding up a tiny trophy, a cheering crowd of tiny
silhouettes.
```

### 3.6 Arena (item 10)

**`arena-boss.png`** [1:1, transparente]

```
Pixel-art boss monster: a menacing-but-cute giant thundercloud with angry
glowing eyes, built from stacked server racks and tangled cables, lightning
bolts in orange, a floating health bar frame (empty, no text) above its head,
transparent background, strong silhouette.
```

### 3.7 Colagem de conquistas (item 11)

**`collage-badges.png`** [16:9, transparente]

```
Pixel-art collage of 12 collectible round badges and shields in different
colors (violet, cyan, orange, green, gold), each with a simple generic symbol
(cloud, key, database cylinder, lightning, shield, gear, rocket, brain chip,
star, flame, book, crown), scattered and slightly overlapping like stickers on
a table, soft shadow under each, transparent background, no text.
```

### 3.8 Divisores (itens 12 e 13) [tile horizontal, transparente]

**`divider-clouds.png`**

```
Seamless horizontal strip of pixel-art cloud edge, white and cream clouds
with soft lavender shading and a flat top-cut so it can sit between two light
sections, transparent
background, left and right edges tile perfectly.
```

**`divider-grass.png`**

```
Seamless horizontal strip of pixel-art grass and soil edge, green blades on
top, dark brown soil below, tiny flowers, transparent background, left and
right edges tile perfectly.
```

### 3.9 CTA final (item 14) [5:2]

```
Pixel-art panoramic sunrise over a calm cloud sea, a lone glowing portal
shaped like a game cartridge slot on a floating island, long soft rays in
orange and pink, a few birds, large empty central area for text.
```

### 3.10 Footer (item 15) [32:7, transparente]

```
Pixel-art dusk skyline strip, the only dark block of the page: deep violet
#1b0f2e silhouettes of towers and server racks with small cyan and orange lit
windows, a campfire with tiny sparks in the left corner, a few stars above,
transparent background, bottom 40% solid deep violet #1b0f2e so it merges with
the footer color.
```

### 3.11 Sprites decorativos (item 16) — 64×64, transparente

```
Pixel-art sprite sheet, 8 sprites on a 4x2 grid, 64x64 each, transparent
background, ink outline: 1 spinning gold coin, 2 four-point sparkle, 3 tiny
floating cloud, 4 heart, 5 mini server rack with blinking lights, 6 storage
bucket (generic, not branded), 7 spark-in-a-circle "function" orb, 8 pixel
mouse cursor arrow with a click burst.
```

Nomes: `coin, sparkle, cloud, heart, rack, bucket, function, cursor`.

### 3.12 Textura (item 17) [tile 1:1]

```
Seamless 64x64 pixel-art dither pattern, subtle 2-tone checkerboard noise in
cream and slightly darker cream #f3e6c8, very low contrast, tileable.
```

### 3.13 OG image (item 18) [1200×630]

```
Pixel-art banner composition: left side calm bright sky leaving space for a
title, right side Nimbo the cloud mascot floating over a grassy hill with a
cloud-city skyline behind, floating coins, soft orange sun. No text.
```

(O título "AWS Quest" é sobreposto depois com a logo.)

---

## 4. Palavras-chave para buscar no Pinterest

Use para montar um _moodboard_ e para colar como imagem de referência (img2img / style reference) na IA.

**Estilo geral / cena do hero**

- `pixel art landscape parallax`
- `pixel art sunset cityscape 16 bit`
- `cozy pixel art scene meadow sky`
- `pixel art floating islands sky`
- `cofounder.co pixel art hero` · `pixel art cloud city`
- `retro game title screen background`
- `pixel art tree forest sunbeams`

**Camadas / parallax**

- `pixel art parallax background layers`
- `pixel art mountain layers foreground midground`
- `pixel art cloud sprite sheet`
- `pixel art loading animation sprite`
- `pixel art bright sky background day`
- `side scroller background assets`

**Tech + fantasia (nuvem / servidor)**

- `pixel art data center`
- `pixel art server rack`
- `cyberpunk pixel art city lights`
- `isometric pixel art server room`
- `pixel art retro console cartridge`

**Mascote / personagem**

- `pixel art character idle sprite sheet`
- `pixel art cute cloud mascot kawaii`
- `pixel art cloud character sprite`
- `kawaii cloud pixel art face`
- `pixel art weather mascot`
- `16 bit hero idle animation`

**Ícones**

- `pixel art icon set rpg`
- `pixel art skill icons 128x128`
- `pixel art ui icons inventory`
- `rpg item icons pixel art trophy medal`

**Arena / boss**

- `pixel art boss battle`
- `pixel art storm cloud monster`
- `pixel art health bar boss ui`
- `jrpg boss sprite pixel`

**Conquistas / badges**

- `pixel art badges achievements`
- `pixel art medals collection`
- `pixel art sticker sheet`
- `pixel art shield emblem set`

**Jornada / cenários**

- `pixel art dungeon interior platformer`
- `pixel art crossroads signpost`
- `pixel art victory podium confetti`
- `mario style question blocks pixel art`

**UI / composição da página**

- `pixel art website design`
- `retro pixel ui dashboard`
- `8 bit landing page`
- `pixel art game ui card frame`
- `hard shadow brutalist card pixel`

**Loading / mascote em ação**

- `pixel art loading screen cute`
- `pixel art spinner loading bar xp`
- `pixel art mascot celebration confetti`

**Rodapé / divisores**

- `pixel art night skyline silhouette`
- `pixel art grass border tileset`
- `pixel art cloud border seamless`
- `pixel art campfire night`

> Dica: para consistência, escolha **3 pins** (cena, personagem, ícones) e use sempre os mesmos como referência de estilo em todos os prompts.

---

## 5. Checklist de entrega

- [ ] Todos os arquivos em `awlq-landing-assets.zip` com os nomes exatos.
- [ ] PNGs com alpha nos itens marcados "sim" (conferir cantos).
- [ ] Sem texto dentro das imagens.
- [ ] Escala de pixel consistente entre hero, ícones e sprites.
- [ ] Nimbo idêntico nos 3 sprite sheets (mesma paleta, mesmo rosto).
- [ ] Cenas em dia claro; só `footer-night.png` e `journey-2.png` (interior) escuros.
- [ ] Peso: hero ≤ 400 KB cada após WebP; ícones ≤ 20 KB.
