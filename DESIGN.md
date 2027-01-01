# DESIGN.md — Cloud Town

Direção visual do Lab Quest, nascida na landing V9 (`awlq-landing/`) e base para o refactor do app.
Página viva com tokens, componentes e assets: rode `bun run dev` em `awlq-landing/` e abra
`/design-system.html` (só existe em dev, não vai para o build).

## Conceito

Uma cidade nas nuvens em pixel art, vivida ao longo de **um dia**: amanhecer → dia → dourado →
crepúsculo → noite. Cada área do produto é um **lugar** da cidade (Oficina dos Labs, Torre do Saber,
Arena, Praça do Pódio, Mural, Café). O mascote **Nimbo** (nuvem) acompanha o jogador e reage ao contexto.

Princípios:

1. **Lugar antes de tela.** Cada seção tem uma cena ilustrada de fundo; a UI flutua sobre ela em
   painéis de papel/vidro. Não há fundo chapado "de app".
2. **O tempo conta a jornada.** A cor do céu indica progresso (dawn = começo, night = conquista/fim).
   Transições entre áreas são pontes de céu (`TimeBridge`), nunca cortes secos.
3. **Ilustração rica, UI quieta.** A arte carrega a cor; os controles usam poucos tokens
   (tinta, papel, sinal laranja). Texto nunca disputa com a cena: sempre sobre painel.
4. **Dados reais ou nada.** Contadores, avaliações e listas vêm da API; sem números inventados.
   Seção sem dado some (não mostra placeholder).
5. **Movimento com propósito.** Scroll dirige a coreografia; tudo respeita `prefers-reduced-motion`.

## Tokens (`awlq-landing/src/acts/shared/tokens.css`)

| Grupo | Token                     | Valor                 | Uso                                                   |
| ----- | ------------------------- | --------------------- | ----------------------------------------------------- |
| Tinta | `--ink` / `--ink-2`       | `#1d1233` / `#3b2a63` | texto, ícones de UI                                   |
| Papel | `--paper`                 | `#fff6e6`             | painéis, cards (`rgb(255 250 240 / .88–.94)` + blur)  |
| Lilás | `--lilac` / `--lilac-d`   | `#c9a7f0` / `#7a4fc2` | realces, links secundários, chips                     |
| Noite | `--night` / `--night-2`   | `#120a2a` / `#241446` | rodapé, painéis escuros (HUD de nível)                |
| Sinal | `--signal` / `--signal-d` | `#ff9900` / `#b34a00` | **só** ação primária e XP (laranja AWS)               |
| Céu   | `--scene-*`               | amostrados das artes  | emendas de cena; sempre amostrar do topo/base do webp |

Tipografia:

- **Instrument Serif** (display, títulos `--t-display`/`--t-h2`, letter-spacing negativo) — voz editorial.
- **Nunito Sans** (leitura, UI, 14–17px, pesos 700–800 em controles).
- **Press Start 2P** (tags, rótulos curtos, botões pixel — `act-pixel`, 10–12px, caixa alta). Nunca em parágrafo.

Movimento: `--ease cubic-bezier(.2,.7,.2,1)`, durações `--d-1 220ms` (hover), `--d-2 520ms`
(entradas), `--d-3 900ms` (cenas), `--d-press 120ms`. Layout: `--wrap min(1120px, …)`, `--gutter clamp(20px,5vw,48px)`.

## Componentes base

| Componente                | Onde                  | Regra                                                                                                                                                    |
| ------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CtaButton` (`.act-cta`)  | primária              | pílula laranja com borda inferior `--signal-d` 4px, brilho em varredura, seta pixel; hover sobe 2px, active desce 3px                                    |
| `.act-secondary`          | link secundário       | texto + sublinhado animado + seta; nunca outro botão laranja ao lado                                                                                     |
| `.act-tag.act-pixel`      | sobretítulo           | Press Start 2P 12px, `--ink-2`                                                                                                                           |
| Painel de papel           | todo texto sobre cena | raio 24px, papel .88 + `backdrop-filter: blur(6px)`, sombra `0 14px 36px rgb(27 16 51 / .18)`                                                            |
| `Icon` (sprite 8×2)       | métricas/atalhos      | `questions, mock-exams, players, certifications, xp, streak, flashcards, mentor, library, arena, ranking, achievements, level, lightning, chest, portal` |
| `Nimbo` (sprite 6×2)      | mascote               | poses `idle, blink, walk1, walk2, point, cheer, read, think, sleep, surprise, wave, trophy`                                                              |
| `TimeBridge`              | entre áreas           | gradiente `from`→`to` + nuvens + blend opcional (`dawn-day`, `day-golden`, `golden-dusk`, `dusk-night`)                                                  |
| `ShopTooltip` / `Hotspot` | objetos da cena       | pontos clicáveis posicionados em % da arte                                                                                                               |
| Cover-box `.v10-scene`    | cena de seção         | `aspect-ratio 2752/1536`, `width: max(100%, 100svh*ratio)`; mobile 1536/2752 via `<picture>`                                                             |
| `LoadingScreen` + onda    | primeira carga        | onda de nuvens, gate com `HARD_CAP`; nunca trava por rede                                                                                                |

## Mapa do app → cidade (proposta para o refactor)

| Rota                                    | Lugar                       | Hora       | Cena existente                                          |
| --------------------------------------- | --------------------------- | ---------- | ------------------------------------------------------- |
| `/login`, `/register`, `/admin/login`   | Portão e guichê de registro | amanhecer  | `gate-dawn`, `registry-dawn` (no app)                   |
| `/forgot-password`, `/reset-password`   | Chaveiro                    | crepúsculo | `keysmith-dusk` (no app)                                |
| `/home`                                 | Praça da cidade             | amanhecer  | `city-square` (no app)                                  |
| `/lab`, `/quest`                        | Oficina dos Labs            | dia        | `labs-workshop`                                         |
| `/simulado`, `/kc`, `/quiz-diario`      | Biblioteca                  | dia        | `library-hall`                                          |
| `/biblioteca`, `/flashcards`, `/mentor` | Torre do Saber              | dourado    | `knowledge-tower`, `flashcard-*`, `nimbo-armchair-talk` |
| `/arena`, `/desafio-semanal`            | Arena                       | dia        | `arena-day`                                             |
| `/leaderboard`, `/players`              | Praça do Pódio              | dourado    | `podium-plaza`                                          |
| `/achievements`, `/jornada`, `/profile` | Mural de troféus            | crepúsculo | `trophy-wall`                                           |
| `/avaliar`, `/noticias`                 | Mural da cidade             | crepúsculo | `notice-board`                                          |
| `/minha-conta`, `/help`                 | Café                        | noite      | `dusk-cafe`                                             |
| Rodapé/estados vazios                   | Cidade dormindo             | noite      | `footer-night`, `nimbo-sleep-cloud`                     |

No app, cada modo já tem arte própria em `public/town/modes/`; a coluna de cena vale para as telas ainda não migradas.

Telas densas (questão, revisão, admin) usam a cena só como moldura/topo esmaecido; o miolo é um
painel de papel largo com tipografia de leitura. Legibilidade > ilustração.

## Casca do app (`awlq-app/src/components/layout/shell.css`)

- As cores vêm dos tokens `--pixel-*` de `globals.css`: cidade de dia no `:root`, à noite no `.dark`. O padrão claro é repetido em `DEFAULT_PIXEL_VARS` (`src/lib/themes.ts`); altere os dois juntos.
- Temas do usuário sobrescrevem `--pixel-*` pelo `ThemeApplier`. Nunca fixe cor nos componentes da casca. Texto sobre cor cheia usa `--pixel-on-primary`, `--pixel-on-accent` e `--pixel-on-danger`.
- `AppSky` (nuvens e estrelas) some com imagem de fundo do usuário e na arena.
- O cabeçalho é uma placa de vidro da largura do conteúdo. Fora da home ele mostra o nome da tela e o botão de voltar, definidos em `app-places.ts`. Não crie outro "voltar" dentro da tela.
- O cabeçalho some ao descer e volta ao subir, mas fica parado durante o simulado, com foco dentro dele ou com menu aberto.
- `Nimbo` (`src/components/town/Nimbo.tsx`) tem 12 poses. Vazio usa `sleep`, erro usa `think`, por meio de `TownState`.
- Nas cenas de login, a arte de desktop não leva personagem: o Nimbo e o brilho dos lampiões são posicionados em % da arte, no objeto `SCENES` de `AuthScene.tsx`. Ao trocar a arte, ajuste esses valores.

## Praça da cidade (`awlq-app/src/features/utils/components/home/`)

- `city-square` é a arte da home e só existe no app. O Nimbo, os pombos, a fonte e as nuvens são vivos: ficam por cima da arte e reagem ao cursor, ao clique e ao caminho do Nimbo.
- Prédios, frases do Nimbo e áreas clicáveis em % da arte ficam em `STREET_BUILDINGS` (`home-places.ts`), com coordenadas próprias para o celular. Lampiões, pombos e pétalas ficam no topo de `StreetScene.tsx`.
- Prédio, cartão e sugestão somem quando o admin desliga a ferramenta ou quando não há o que fazer nela, como o desafio semanal fechado.
- A Jornada do Herói tem seção própria (`JornadaBanner`), fora da grade de modos.

## Arte dedicada por modo

Todo modo de estudo tem uma arte só dele. Ela é a capa da tela (`PlaceCover`) e a ilustração do cartão na home.

- Um modo novo entra em `PLACE_NAMES` e em `public/town/modes/<id>.webp` no mesmo PR. O teste `app-places.test.tsx` falha se a arte faltar.
- Não recorte outra cena nem repita a arte de outro modo. Siga as regras e os prompts de `docs/artes/lote-14-lugares-do-app.md`.
- Para trocar uma arte, salve com outro nome de arquivo. O navegador guarda as imagens otimizadas por um ano, e o nome antigo continuaria mostrando a arte velha.
- O assunto fica à direita e os 40% da esquerda são calmos, porque o Nimbo e o nome do lugar ficam ali.
- Com questão na tela (`data-study-session`), a capa vira uma faixa baixa. A leitura vem primeiro.

- `pickNextSteps` escolhe os próximos passos só com dados reais: quiz do dia, cards vencidos, sequência e destaques.

## Oficina dos Labs (`awlq-app/src/features/labs/`)

- `/lab` é o catálogo, `/lab/[slug]` é o lab e `/lab/colar` transforma um texto colado em quest.
- O diagrama é dado, não imagem: ícones em uma grade, molduras aninhadas e setas numeradas, validados por `labDiagramSchema`. O app desenha em SVG e gira a grade no celular.
- O diagrama segue o padrão da AWS. Tudo que roda na AWS fica na moldura "AWS Cloud"; usuário, cliente e e-mail ficam fora. Use VPC, sub-redes, conta e Auto Scaling quando o lab tiver esses limites.
- Os ícones de `awlq-app/public/aws/` são os oficiais (AWS Architecture Icons), copiados do pacote `aws-icons` 3.3.0. Não mude cor nem forma. Ícone novo entra na pasta e em `LAB_ICONS`.
- As cores das molduras são as da AWS e ficam fixas em `labs.css`. Texto, setas e números usam os tokens `--pixel-*`.
- O SVG é decorativo. A lista numerada abaixo dele é a alternativa em texto e precisa contar o mesmo caminho.
- O texto é um markdown com títulos fixos (`lab-body.ts`). Toda etapa tem Console, CLI e Conferir, e todo lab termina com Limpeza.
- Os labs da equipe ficam em `awlq-app/prisma/labs/` e vão para o banco com `bun run db:seed:labs`, que não sobrescreve edições do admin.

## Regras de produção de arte

- Gerar fora (prompts em `docs/artes/`), salvar em `awlq-landing/public/art/v9/<grupo>/`
  ou, no app, em `awlq-app/public/town/<grupo>/`. Cenas: 2752×1536 desktop + 1536×2752 mobile, webp lossy q82 (~350–450 KB).
  Sprites e objetos com borda de pixel: webp **lossless**. Céus/nuvens suaves: lossy q82.
- Cortar faixas de transição pintadas na arte e refazer a emenda em CSS (gradiente com cores amostradas).
- Overlays (glows, hotspots, sprites) posicionados em **% da arte**, com coordenadas separadas para mobile.

## Armadilhas aprendidas

- `filter: blur()` em fundo full-bleed escurece as bordas e cria faixa na emenda → use `mask-image` em degradê.
- Imagens fora da dobra: `loading="lazy"`; CSS backgrounds carregam mesmo fora da tela — evite em cenas tardias.
- Atualizações por frame via `style.setProperty`/`dataset`, nunca `setState`.
- `number` do `useI18n` é `Intl.NumberFormat` → `number.format(n)`.
- Links para o app sempre via `appLink()`; nada de URL fixa.
- Contraste: texto sobre cena sempre em painel; nav precisa de fundo próprio sobre céus claros/rosa.
- Pendências de UX conhecidas: nav apagada sobre rosa, vazio na saída do hero, painel da Torre cobre a
  poltrona no mobile, cabeçalho do mural encosta na 1ª fileira de notas.
