# AWS Quest — Assets V2 (upgrade da landing + companheiro Nimbo)

Complementa `ASSETS-PROMPTS.md` (V1 continua válido; **nada do V1 precisa ser refeito**, exceto onde a seção 8 disser). Todos os prompts usam o **Bloco de estilo** e o **negative prompt** da seção 1 do V1, mais as regras do item 0 abaixo.

---

## 0. Regras para os novos assets

1. **Sempre anexe como referência de estilo** `mascot-idle.png` (design do Nimbo) e `hero-near.png` (paleta/escala de pixel). O Nimbo precisa ser idêntico em todos os sheets.
2. **Frames de sprite: 128×128, uma única linha**, mesmo ponto de ancoragem em todos (centro horizontal, "pés/base da nuvem" a 12 px do fundo do frame), para eu trocar de animação sem o personagem "pular". Frame vazio nunca; sem sombra no chão (a sombra é CSS).
3. Fundo transparente, sem texto, sem logos oficiais da AWS.
4. Gere em tamanho nativo (128 px por frame) ou em 2× e reduza com _nearest neighbor_; passe por um _pixel snapper_ se a IA gerar pixel falso.
5. Entrega em PNG, mesmos nomes abaixo, pasta `awlq-landing/public/art/v2/` (subpastas indicadas). Atualize também o `manifesto.json` com dimensões e nº de frames.
6. Nimbo em **olhar para a direita** por padrão (eu espelho por CSS quando precisar).

---

## 1. Diagnóstico do feedback → o que muda

| Ponto levantado                                                                 | Decisão                                                                                                                                                                                                                                                                                                                                                     | O que precisa de arte |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Hero com texto "padrão de IA", header e CTA sem graça, notebook mal posicionado | Hero vira **cena de diálogo de jogo**: o Nimbo "fala" numa caixa de diálogo com texto digitado; header vira **HUD de jogo** (nível, barra de XP que avança com o scroll, abas em formato de cartucho); CTA vira botão **START** com 3 estados e efeito de clique; o Nimbo trabalha numa **ilha flutuante com mesa**, com o notebook virado para o visitante | Item 3 (hero/HUD/CTA) |
| Nimbo acompanhando o scroll até a certificação (scrolltelling)                  | **GSAP ScrollTrigger + MotionPath**; o Nimbo é um elemento `fixed` com máquina de estados (um sprite por capítulo); 8 capítulos, termina recebendo a certificação com o badge real vindo da API                                                                                                                                                             | Itens 2 e 4           |
| Features "só lista"                                                             | Seção vira **console de jogos**: cada feature é um **cartucho**; ao passar o mouse, o cartucho levanta, o Nimbo reage e uma "telinha" mostra a prévia; clicar encaixa o cartucho e abre o detalhe                                                                                                                                                           | Item 5                |
| Arena: boss estático e badges confusos no fundo                                 | Boss vira **sprite animado** (idle/ataque/dano/derrota) reagindo ao ponteiro e ao scroll; **colagem de badges sai da Arena** e vira a seção **Conquistas**, com prateleira organizada e badges bloqueados/desbloqueados                                                                                                                                     | Itens 6 e 7           |
| CTA final/footer: cards de links com perspectiva                                | Links viram **portais** (cards 3D com tilt por perspectiva), cada um com sprite animado próprio                                                                                                                                                                                                                                                             | Item 8                |
| Falta seção de certificações e de outras features                               | Novas seções: **Certificações** (prateleira com badges reais), **Níveis e XP**, **Mentor IA**, **Flashcards/Revisão**, **Streak/Quiz diário/Desafio**, **Ranking**, **Biblioteca/Notícias**, **Changelog**                                                                                                                                                  | Itens 9–13            |
| Loading simples                                                                 | Loading com **cena grande** e transição **"pull-up"**: Nimbo decola, uma muralha de nuvens sobe e revela a página                                                                                                                                                                                                                                           | Item 14               |
| Nimbo no app (clicar, arrastar, companheiro)                                    | Pacote de **estados do companheiro** (item 2) pensado para uso no app e na landing                                                                                                                                                                                                                                                                          | Item 2                |

### Scrolltelling: GSAP ou Rive?

- **GSAP (já instalado, 3.15.1).** `ScrollTrigger` + `MotionPathPlugin` fazem o Nimbo seguir uma trilha SVG durante o scroll e trocar de sprite por capítulo (`onEnter`/`onLeaveBack`). Sem dependência nova, sprites já funcionam, e também serve para o companheiro no app. _(Plugins do GSAP são gratuitos nas versões recentes; vou confirmar a licença/versão na hora de implementar.)_
- **Rive** é ótimo para _state machines_ e personagens riggados, mas exige redesenhar o Nimbo como vetor/mesh e perde o visual pixel-art. **Não recomendo agora**; só vale se um dia o companheiro precisar de física/rig complexo.

### Roteiro do scrolltelling (8 capítulos)

| #   | Capítulo                | Seção da página      | Estado do Nimbo                   | Dados do app usados                 |
| --- | ----------------------- | -------------------- | --------------------------------- | ----------------------------------- |
| 1   | Acordar                 | Hero                 | `sleep` → `wake` → `wave`         | —                                   |
| 2   | Escolher a certificação | Certificações        | `walk` até a placa, `think`       | `certifications[]` (código + badge) |
| 3   | Estudar                 | Features (cartuchos) | `read`, `type`                    | `features[]`, `stats.questions`     |
| 4   | Errar e revisar         | Revisão/Flashcards   | `confused` → `read`               | feature `revisao`, `flashcards`     |
| 5   | Pedir ajuda             | Mentor IA            | `talk` com a coruja               | feature `mentor`                    |
| 6   | Enfrentar o chefão      | Arena                | `fear` → `attack`                 | feature `arena`                     |
| 7   | Subir no ranking        | Níveis/Ranking       | `dance`, `levelup`                | `stats.users`, níveis do app        |
| 8   | Certificação            | CTA                  | `cert` (recebe o badge) → `cheer` | badge real via `badgeImageUrl`      |

---

## 2. NIMBO — pacote de estados (landing + companheiro do app)

> Gere **primeiro** a _character sheet_ de referência (prompt abaixo) e use-a, junto com `mascot-idle.png`, como referência em **todos** os sheets. Cada sheet = 1 linha, frames de 128×128, mesma ancoragem.

**Referência ampliada** [3:2, transparente] — `v2/nimbo/_reference.png` (não vai para o site)

```
Pixel-art character model sheet of "Nimbo", a cute charismatic cloud mascot:
white-cream fluffy cloud body with lavender-blue shading, big round glossy eyes
with white highlights, pink cheeks, tiny smile, two small stubby arms, tiny
orange lightning tuft on top. Show 12 expressions in a grid (neutral, happy,
laughing, surprised, sad, angry, confused, thinking, sleepy, determined,
scared, proud) and 3 turnarounds (front, 3/4, side). Ink outline #2f2a23,
transparent background, consistent proportions.
```

**Prompt-modelo (preencha a ação):**

```
[Bloco de estilo] Pixel-art sprite sheet, N frames in a single row, 128x128
each, Nimbo the cloud mascot (same design as the reference), facing right,
same anchor point in every frame, transparent background, no ground shadow, no
text. Action: <AÇÃO>. Smooth loop between last and first frame.
```

| Arquivo (`v2/nimbo/`)          | Frames | Loop | Ação (`<AÇÃO>`)                                                                    | Gatilho                |
| ------------------------------ | ------ | ---- | ---------------------------------------------------------------------------------- | ---------------------- |
| `idle-blink.png`               | 6      | sim  | flutua suave e pisca 1×, balança a mecha de raio                                   | padrão                 |
| `look.png`                     | 5      | não  | olhar: esquerda, diag. esq., frente, diag. dir., direita (1 frame por direção)     | segue o cursor         |
| `walk.png`                     | 6      | sim  | flutua/desliza para a direita com bounce leve, braços balançando                   | scroll (movimento)     |
| `run.png`                      | 6      | sim  | desliza rápido inclinado para a frente, gotinhas de vento                          | scroll rápido          |
| `jump.png`                     | 6      | não  | agacha, salta, pico, desce, aterrissa amassando                                    | clique / obstáculo     |
| `wave.png`                     | 4      | sim  | acena com um braço sorrindo                                                        | chegada, hover no logo |
| `wake.png`                     | 6      | não  | acorda de `sleep`: abre os olhos, espreguiça, bocejo                               | início do capítulo 1   |
| `sleep.png`                    | 6      | sim  | dorme com "zzz" em pixels, nuvem encolhe/expande ao respirar                       | inatividade            |
| `yawn.png`                     | 5      | não  | boceja grande, olhos lacrimejando                                                  | antes de dormir        |
| `read.png`                     | 6      | sim  | segura um livro aberto, olhos acompanham linhas, vira a página                     | capítulos 3/4          |
| `type.png`                     | 6      | sim  | digita num notebook minúsculo (tela voltada para o espectador), faíscas nas teclas | capítulo 3             |
| `think.png`                    | 6      | sim  | pensativo, "..." e lâmpada que acende no último frame                              | escolhas, mentor       |
| `confused.png`                 | 4      | sim  | tela com X, gotas de suor, interrogação sobre a cabeça                             | erro de questão        |
| `sad.png`                      | 4      | sim  | murcha, olhos marejados, nuvenzinha de chuva sobre a cabeça                        | derrota na arena       |
| `talk.png`                     | 6      | sim  | fala: boca abrindo/fechando, gesticula                                             | caixa de diálogo       |
| `point.png`                    | 4      | sim  | aponta para a direita com um braço, piscando                                       | tutorial/CTA           |
| `poke.png`                     | 4      | não  | levou um cutucão: achata, olhos viram "> <", volta                                 | clique                 |
| `pet.png`                      | 6      | sim  | adora o carinho: olhos de arco, bochechas, corações                                | clique longo / afago   |
| `drag.png`                     | 3      | sim  | sendo segurado: pernas/braços balançando, expressão de surpresa                    | arrastar               |
| `fall.png`                     | 3      | sim  | caindo, braços para cima, vento                                                    | soltou o arraste       |
| `land.png`                     | 4      | não  | impacto no chão: achata, estrelinhas, volta ao normal                              | fim da queda           |
| `bounce.png`                   | 6      | sim  | quica com squash and stretch                                                       | feedback positivo      |
| `dance.png`                    | 8      | sim  | dança com notas musicais                                                           | ranking, level up      |
| `cheer.png` (novo, mais longo) | 6      | não  | pula e levanta os braços, confete                                                  | acerto, conquista      |
| `levelup.png`                  | 8      | não  | brilha, cresce um pouco, anel de luz e estrelas, flash                             | subir de nível         |
| `fear.png`                     | 4      | sim  | treme, olhos pequenos, suor frio                                                   | boss aparece           |
| `attack.png`                   | 6      | não  | carrega e dispara um raio laranja para a direita                                   | acerto na arena        |
| `hit.png`                      | 4      | não  | leva um golpe, é empurrada, pisca em branco                                        | erro na arena          |
| `cert.png`                     | 8      | não  | recebe um certificado/badge dourado flutuando, olhos brilham, orgulho              | capítulo 8             |
| `launch.png`                   | 6      | não  | **decola** para cima com chama laranja e rastro de nuvem (tela de loading)         | transição              |
| `peek.png`                     | 5      | não  | espia pela borda inferior/lateral da tela e se esconde                             | easter egg, HUD        |
| `sneeze.png`                   | 5      | não  | espirro fofo que solta uma nuvenzinha                                              | easter egg             |
| `hearts.png`                   | 4      | sim  | corações subindo (efeito separado, 128×128, sem o Nimbo)                           | sobre `pet`            |

### Acessórios por nível (overlays, 128×128, mesma ancoragem do `idle-blink` frame 1)

Compatíveis com a progressão de níveis do app (6 níveis, ver `lib/levels.ts`; ajuste os nomes aos reais).
`v2/nimbo/acc/`: `lv1-none.png` (vazio), `lv2-scarf.png` (cachecol cyan), `lv3-glasses.png` (óculos redondos), `lv4-cap.png` (boné com cloud), `lv5-headset.png` (headset), `lv6-crown.png` (coroa dourada). Prompt:

```
[Bloco de estilo] Pixel-art overlay accessory only, 128x128, aligned to Nimbo the
cloud mascot's head/body (reference attached), transparent background, no
character, just the accessory: <ITEM>.
```

### Efeitos reutilizáveis (`v2/fx/`)

`confetti.png` (8 frames, 128×128), `fireworks.png` (8 frames, 192×192), `sparkle-burst.png` (6, 96×96), `smoke-puff.png` (6, 96×96), `speedlines.png` (4, 256×128), `xp-pop.png` (6, 96×96, estrela + "+" sem texto), `lightning-bolt.png` (4, 128×256), `rain-drops.png` (4, 128×128 tile).

---

## 3. Hero, HUD (header) e botão START

**`v2/hero/island-desk.png`** [4:3, 1200×900, transparente] — ilha flutuante com a mesa onde o Nimbo senta

```
[Bloco de estilo] Pixel-art floating grass island seen in slight 3/4 front view,
a small wooden desk on top with an open laptop turned diagonally so its screen
faces the viewer (screen blank cyan glow), two stacked books, a steaming mug,
a tiny potted plant, a floating server-rack lantern, cables dangling like
vines under the island, tiny waterfalls of cloud mist from the island edge,
an EMPTY spot behind the laptop for a small cloud mascot to sit, bright
daylight, transparent background.
```

**`v2/hero/dialog-box.png`** [9-slice, 96×96, transparente] — caixa de diálogo estilo RPG

```
[Bloco de estilo] Pixel-art RPG dialogue box frame, cream interior #fff8ea, thick
ink border #2f2a23, stepped pixel corners, small lavender accent corners, tiny
triangular tail on the bottom-left, designed as a 9-slice (corners distinct,
edges tileable), 96x96, transparent background, no text.
```

**`v2/hero/press-start.png`** [3 frames, 192×64] — botão START: estados `idle`, `hover`, `pressed` lado a lado

```
[Bloco de estilo] Pixel-art game button, 3 states side by side 192x64 each:
idle (orange #e06700 with hard ink shadow offset), hover (brighter orange,
raised 4px, small sparkle on the top-left corner), pressed (darker, shadow
removed, pressed down 4px). A small triangle "play" icon on the left. No text.
```

**`v2/hero/hud-frame.png`** [9-slice, 96×96 + peças] — moldura do header como HUD

```
[Bloco de estilo] Pixel-art game HUD top bar frame, cream interior, ink border, a
small notch on the left for a level badge, a long empty rounded-rect slot in
the middle for an XP bar, 9-slice friendly, 96x96, transparent background.
```

**`v2/hero/xp-bar-sheet.png`** [3 peças, 128×24] — `frame` (vazia), `fill` (laranja com brilho, tileável horizontal), `cap` (ponta brilhante).
**`v2/hero/nav-cartridge-tab.png`** [2 estados lado a lado, 160×56] — aba de cartucho (normal, ativa/levantada), sem texto.
**`v2/hero/level-badge.png`** [sheet 6 níveis, 6× 64×64] — emblemas de nível crescentes (bronze → cristal), sem números.

> Direção de copy do hero (para o Codex, sem arte): abrir com o Nimbo "acordando" e a caixa de diálogo digitando: _"Oi! Eu sou o Nimbo. Vou estudar AWS com você — prova por prova."_ Logo só no nav (tirar a logo duplicada do hero). Sem bloco de 4 linhas gigantes.

---

## 4. Trilha do scrolltelling e cenário dos capítulos

**`v2/story/trail-tile.png`** [tile vertical, 600×600, transparente] — trilha de terra/nuvem que o Nimbo percorre (a linha curva é SVG; isto é só a textura)

```
[Bloco de estilo] Seamless pixel-art winding dirt-and-cloud-stone path, top-down-ish
3/4 view, tiny flowers and pebbles at the edges, tileable vertically,
transparent background outside the path.
```

**`v2/story/props.png`** [grade 4×3, 256×256 cada, transparente] — props dos capítulos, cada um separado depois:

```
[Bloco de estilo] Pixel-art prop sheet, 4x3 grid, 256x256 each, ink outline, hard
shadow, transparent background: 1 big wooden signpost with five empty round
badge slots glowing, 2 cozy cloud desk with laptop and lamp, 3 tall stack of
floating books with sparkles, 4 exam paper with a stopwatch, 5 hourglass
with glowing sand, 6 fan of five flashcards, 7 wizard-owl perch with lantern,
8 podium with three steps, 9 golden pedestal with a glowing empty frame, 10
treasure chest closed, 11 treasure chest open with light, 12 checkpoint flag.
```

Nomes (após recorte): `signpost, desk, books, exam, hourglass, flashcards, owl-perch, podium, pedestal, chest-closed, chest-open, flag`.

**`v2/story/chapter-bg-1..8.png`** [1920×1080, **sem transparência**, bem claros e leves, com a área central livre] — fundos de cada capítulo; parallax sutil atrás dos conteúdos. 1 manhã/meadow; 2 encruzilhada; 3 biblioteca flutuante; 4 jardim de cartas; 5 torre da coruja; 6 arena aberta com céu de tempestade (único mais escuro); 7 estádio de nuvens com bandeirolas; 8 colina ao amanhecer com portal. Prompt-base:

```
[Bloco de estilo] Pixel-art wide scene, bright and airy, <CENA>, soft depth with
layered cloud wisps, large calm empty center for page content, 1920x1080, no
characters, no text.
```

---

## 5. Features como console de cartuchos

**`v2/features/console.png`** [3:1, 1800×600, transparente] — console grande com slot e **telinha vazia**

```
[Bloco de estilo] Pixel-art oversized retro handheld/desktop console shown from the
front, purple body matching the AWS Quest logo console, a wide empty dark
screen in the center (clean flat cyan-black, no content), a cartridge slot on
top with soft glow, small orange and cyan indicator lights, a D-pad and two
buttons on the sides, transparent background.
```

**`v2/features/cartridge-{estudar|competir|evoluir|comunidade}.png`** [160×200, transparente] — 4 cores base, **etiqueta vazia** (o ícone da feature entra por HTML)

```
[Bloco de estilo] Pixel-art game cartridge, front view, 160x200, ink outline, hard
shadow, blank cream label area in the upper half, grip ridges at the bottom,
color <COR>, transparent background. Colors: estudar = cyan #2bb6e8,
competir = orange #ff9900, evoluir = grass green #008f52, comunidade = lavender
#b9a2e0.
```

**`v2/features/screen-frame.png`** [9-slice, 96×96] — moldura de "monitor/CRT" para mostrar **prints reais do app** dentro (pixelizados por CSS).
**`v2/features/icons-extra/{sprint,noticias,changelog,players}.png`** [128×128, transparente] — os 4 ícones que **faltam** (os outros 14 já existem). Use o mesmo estilo/contorno de `icons/`:

```
[Bloco de estilo] Pixel-art icon set, 2x2 grid, 128x128 each, thick ink outline
#2f2a23, hard offset shadow, same style as the existing feature icons:
1 lightning stopwatch with a "5" shaped bolt (Sprint), 2 folded newspaper with
a cloud headline block (Notícias), 3 scroll patch-notes with a green plus
(Changelog), 4 two player cards with tiny avatars side by side (Perfis).
```

---

## 6. Arena v2 — boss animado

Frames de 192×192, uma linha, transparente, mesmo boss de `arena-boss.png` (anexe como referência).

| Arquivo (`v2/arena/`)   | Frames      | Loop | Ação                                                                                     |
| ----------------------- | ----------- | ---- | ---------------------------------------------------------------------------------------- |
| `boss-idle.png`         | 6           | sim  | respira, relâmpagos internos piscam, cabos balançam                                      |
| `boss-taunt.png`        | 6           | sim  | ri/rosna, olhos brilham mais, balança os racks                                           |
| `boss-attack.png`       | 6           | não  | junta energia e solta um raio grande para a esquerda                                     |
| `boss-hit.png`          | 4           | não  | recebe dano: recua, pisca em branco, faíscas                                             |
| `boss-defeat.png`       | 8           | não  | racks soltam, nuvem se desfaz em chuva de pixels e moedas                                |
| `boss-eyes.png`         | 5           | não  | só os olhos: direções esq/dir/cima/baixo/centro (para seguir o cursor, sobrepor ao idle) |
| `boss-hpbar-frame.png`  | 1 (384×48)  | —    | barra de vida vazia, sem texto, e `boss-hpbar-fill.png` (16×32 tile vermelho-laranja)    |
| `fx-boss-lightning.png` | 4 (256×128) | sim  | raio horizontal do boss                                                                  |

Prompt-modelo:

```
[Bloco de estilo] Pixel-art sprite sheet, N frames in a row, 192x192 each, the
thundercloud-server-rack boss (reference attached), transparent background,
same anchor every frame, no text. Action: <AÇÃO>.
```

## 7. Conquistas — prateleira organizada (substitui a colagem)

**`v2/achievements/shelf.png`** [16:9, 1600×900, transparente] — 3 prateleiras de madeira com 4 slots **vazios** cada

```
[Bloco de estilo] Pixel-art wooden display shelves with three rows, each with four
round empty recesses/slots with soft shadows, small cloud decorations on the
side, tidy symmetrical composition, transparent background, no items.
```

**`v2/achievements/badge-{cloud,key,database,bolt,shield,gear,rocket,brain,star,flame,book,crown}.png`** [96×96, transparente] — **um arquivo por badge** (dá para travar/destravar por CSS)

```
[Bloco de estilo] Pixel-art badge set, 4x3 grid, 96x96 each, round collectible
medals with ornate rim and a simple generic symbol: cloud, key, database,
lightning bolt, shield, gear, rocket, brain chip, star, flame, open book,
crown. Violet/cyan/orange/green/gold rims, ink outline, transparent background,
no text.
```

**`v2/achievements/badge-locked.png`** [96×96] — silhueta cinza com cadeado pequeno (usada nos bloqueados).
**`v2/achievements/unlock-burst.png`** [6 frames, 128×128] — brilho ao desbloquear.

---

## 8. Footer + CTA com "portais"

**`v2/portals/portal-{signup,login,changelog,github,privacy}.png`** [4 frames, 160×160 cada, uma linha, transparente] — portais animados (um por link)

```
[Bloco de estilo] Pixel-art sprite sheet, 4 frames in a row, 160x160 each, a small
shimmering portal/warp-pipe door in <COR e FORMATO>, soft swirling particles,
ink outline, transparent background, no text. Loop.
```

- `signup`: portal dourado/laranja com estrela · `login`: porta de chave roxa · `changelog`: pergaminho flutuante verde · `github`: portal escuro-lavanda com um polvo-nuvem genérico (sem logo oficial) · `privacy`: escudo azul.

**`v2/portals/card-frame.png`** [9-slice, 96×96] — moldura de card com cantos de "cartucho", versão `a` (clara) e `b` (escura, para o footer).
**`v2/portals/chest-closed.png` / `chest-open.png`** [192×192] — para o CTA final ("abra o baú").
**`v2/portals/footer-night-v2.png`** [2560×700] — igual ao V1, mas com **espaço livre** para 5 cards em linha e o Nimbo dormindo numa fogueirinha no canto (sprite `sleep` pode ser sobreposto).

---

## 9. Certificações (seção nova)

**`v2/certs/shelf.png`** [1800×500, transparente] — prateleira de troféus com 6 pedestais

```
[Bloco de estilo] Pixel-art long trophy shelf with six small circular pedestals, a
warm spotlight above each, cream and wood tones, a ribbon banner space on top,
tidy, transparent background, no items.
```

**`v2/certs/frame-gold.png`** [256×256, transparente] — moldura dourada vazia onde entra o **badge real** (`badgeImageUrl`)
**`v2/certs/frame-locked.png`** [256×256] — mesma moldura "apagada" com cadeado (usada enquanto o usuário "ainda não conquistou")
**`v2/certs/ribbon.png`** [512×96] — faixa vazia para o nome da certificação
**`v2/certs/pedestal-glow.png`** [6 frames, 256×128] — pedestal acendendo

## 10. Níveis e XP (seção nova)

**`v2/levels/level-{1..6}.png`** [160×160] — emblema + degrau da escada, 6 evoluções (do bronze simples ao cristal flutuante), sem números. (Os 6 níveis reais do app definem os nomes.)
**`v2/levels/stairs.png`** [2000×700, transparente] — escadaria de nuvens subindo na diagonal com 6 patamares.

```
[Bloco de estilo] Pixel-art diagonal staircase of clouds with six landings going up
to the right, each landing a slightly different color from bronze to crystal,
transparent background, no characters, no text.
```

`xp-orb.png` [4 frames, 64×64] — orbe de XP pulsando.

## 11. Mentor IA, Flashcards e streaks

**`v2/mentor/owl-idle.png`** [6 frames, 160×160, transparente] — coruja mago-mentor (pedrinhas de lanterna, óculos), **estilo do Nimbo** · `owl-talk.png` [6 frames] · `owl-think.png` [6 frames].
**`v2/mentor/bubble-9slice.png`** [96×96] — balão de fala creme com cauda, 9-slice · `typing-dots.png` [3 frames, 64×32].
**`v2/review/card-flip.png`** [8 frames, 192×256, transparente] — carta virando (frente/verso em branco com ícone de relâmpago atrás).
**`v2/review/deck.png`** [1200×500] — mesa com baralho de flashcards espalhado.
**`v2/streak/flame.png`** [6 frames, 96×96] — chama de streak em 3 intensidades (sheet 3 linhas × 6).
**`v2/streak/calendar.png`** [1000×700, transparente] — calendário pixel com 7 casas vazias para marcar os dias, estrelinhas, **sem números**.
**`v2/streak/stamp-check.png`** [6 frames, 96×96] — carimbo de "check" batendo.

## 12. Ranking, Biblioteca e Notícias

**`v2/ranking/podium.png`** [1000×600, transparente] — pódio de 3 degraus com coroa no 1º lugar e **sem personagens**.
**`v2/ranking/rivals.png`** [grade 3×1, 128×128 cada] — 3 nuvens rivais (mesma família do Nimbo, cores diferentes: rosa, verde-menta, âmbar) para ficarem nos degraus.
**`v2/ranking/crown-spin.png`** [6 frames, 96×96].
**`v2/library/bookshelf.png`** [1400×600, transparente] — estante com livros de cores variadas e uma lupa; **espaços vazios** para cartões HTML.
**`v2/library/newspaper.png`** [6 frames, 160×160] — jornal sendo dobrado/aberto. **`v2/library/book-open.png`** [6 frames, 128×128] — livro com páginas virando.

## 13. Changelog e extras

**`v2/misc/patchnotes-scroll.png`** [5 frames, 192×192] — pergaminho se desenrolando.
**`v2/misc/version-tag.png`** [192×64] — plaquinha vazia para o `v{version}` (HTML por cima).
**`v2/misc/divider-v2-{sky,meadow,night}.png`** [2560×220, tileável] — divisores novos para transições entre seções com variantes de cor.

## 14. Loading v2 e transição "pull-up"

**`v2/loading/bg.png`** [16:9, 2560×1440, **sem transparência**] — cena grande de fundo da loading

```
[Bloco de estilo] Pixel-art grand panoramic scene, a huge sea of pastel clouds under
a bright sky with floating islands, tiny distant server-rack towers, a big soft
sun, subtle god rays, rich in details but with a calm empty center-bottom area
for a loading bar, no characters, no text.
```

**`v2/loading/cloud-wall.png`** [2560×2400, transparente] — **muralha de nuvens** em coluna alta: topo sólido creme, a parte de baixo termina numa borda recortada de nuvens; sobe cobrindo a tela (pull-up) e revela a página

```
[Bloco de estilo] Pixel-art tall wall of stacked cloud layers, solid cream at the
top fading into scalloped cloud edges at the bottom, three depth layers
(back lavender, middle white, front cream) so it can parallax, 2560x2400,
transparent below the edge, tileable horizontally.
```

(Gere também `cloud-wall-back.png`, `cloud-wall-mid.png`, `cloud-wall-front.png` separados, 2560×1400 cada, para subirem em velocidades diferentes.)
**`v2/loading/bar-frame.png`** [448×56] barra de XP com moldura detalhada · **`bar-fill.png`** [16×40 tileável] · **`bar-glow.png`** [8 frames, 64×56 brilho na ponta].
**`v2/loading/tips.png`** [32×32 sheet de 4 mini-ícones: dica, relâmpago, livro, troféu] para a rotação de dicas (texto em HTML).

> Sequência da transição (para o Codex): Nimbo termina o carregamento → `launch.png` (decola) → as 3 camadas da `cloud-wall` sobem em velocidades diferentes (translateY −100%, 900 ms, ease-in-out) → logo e barra somem com fade → o hero revela por baixo com o Nimbo já em `wave`. Reduced-motion: só um fade de 200 ms.

---

## 15. Resumo do que gerar (ordem sugerida)

1. **Nimbo**: referência ampliada → `idle-blink`, `walk`, `wake/sleep`, `read`, `type`, `think`, `talk`, `cheer`, `cert`, `launch` (os 10 do roteiro do scrolltelling) → o resto (`poke`, `pet`, `drag`, `fall`, `land`, etc. para o companheiro) → acessórios.
2. **Hero**: `island-desk`, `dialog-box`, `press-start`, HUD.
3. **Loading**: `bg`, `cloud-wall` (3 camadas), barras.
4. **Features**: console, 4 cartuchos, 4 ícones extras, `screen-frame`.
5. **Arena v2**: boss (idle, attack, hit, defeat, eyes).
6. **Conquistas**: prateleira + 12 badges separados.
7. **Certificações e níveis**: prateleira, molduras, escadaria.
8. **Mentor, revisão, streak, ranking, biblioteca**.
9. **Portais do footer** e o resto.

Contagem: ~35 sprite sheets do Nimbo + ~60 arquivos de cenário/props/UI. Se precisar cortar para a primeira entrega: itens 1 (só os 10 do scrolltelling), 2, 3, 4 e 5 já mudam a percepção da página; o resto pode vir em uma segunda leva.

---

## 16. Dados do app que alimentam as seções (para a Fase A v2)

Hoje o endpoint devolve `version`, `certifications[]`, `features[]` e `stats{questions, simulados, users, certifications}`. Para as seções novas valem mais campos públicos e agregados (nada pessoal): `levels[]` (nome + XP mínimo), `achievements` (total e lista com código/nome), `arenaBosses` (total e nomes), `topPlayers` (só se o app já expõe o ranking publicamente; senão, não). Eu valido o que já é público no app antes de pedir isso ao Codex.

---

## 17. Palavras-chave de Pinterest (novas)

**Hero / cena com personagem**

- `pixel art floating island desk` · `pixel art cozy desk laptop island` · `pixel art dialogue box rpg` · `rpg textbox pixel art cream`
- `pixel art game hud xp bar` · `retro game start button pixel`

**Mascote / sprites**

- `pixel art cute mascot sprite sheet animation` · `kawaii pixel cloud character emotes` · `pixel art character emotions sheet`
- `pixel art idle walk jump sprite sheet` · `pixel art level up effect` · `pixel art squash and stretch`
- `pixel art companion pet desktop` · `tamagotchi pixel pet` · `pixel art pet interactions`

**Scrolltelling / cenários**

- `scrollytelling pixel art website` · `pixel art journey map` · `pixel art parallax adventure background`
- `pixel art library floating books` · `pixel art arena sky storm` · `pixel art stairs clouds`

**Features / console**

- `pixel art game cartridge collection` · `retro console pixel art front view` · `pixel art crt monitor frame`

**Boss / conquistas**

- `pixel art boss sprite sheet attack` · `pixel art boss defeat animation` · `pixel art health bar frame`
- `pixel art trophy shelf` · `pixel art achievement badges set` · `pixel art medals locked unlocked`

**Portais / footer**

- `pixel art portal animation` · `pixel art warp pipe door` · `pixel art treasure chest open` · `pixel art campfire night`

**Loading / transição**

- `pixel art loading screen scenery` · `pixel art cloud transition wipe` · `pixel art rocket launch sprite`

> Dica: salve ~5 pins de **personagem** (poses/emotes) e ~5 de **cenário claro**; use sempre os mesmos como referência em todos os prompts de uma mesma categoria.

---

## 18. Checklist de entrega V2

- [ ] Arquivos em `awlq-landing/public/art/v2/` com nomes e subpastas exatos.
- [ ] Frames de 128×128 (Nimbo) / 192×192 (boss) com **mesma ancoragem**; sem frame vazio ou cortado.
- [ ] Nimbo idêntico em todos os sheets (rosto, proporção, paleta).
- [ ] Alpha limpo nas bordas, sem halo branco.
- [ ] `manifesto.json` atualizado com dimensões, nº de frames e duração sugerida.
- [ ] Cenas claras (exceto Arena e `footer-night-v2`).
- [ ] Nenhum texto dentro das imagens; nenhum logo oficial da AWS.
