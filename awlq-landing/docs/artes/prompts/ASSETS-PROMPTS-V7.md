# Lote V7: a landing como jogo (tela de título, HUD, cenas, vitória)

Documento para você gerar as imagens. O Codex NÃO gera arte: com os arquivos em `public/art/v7/`, ele só os aplica onde a coluna "Onde usar" indica. Os fundos `v6/bg/ch*` e as nuvens V6 continuam valendo: este lote só cobre o que falta.

## Por que este lote

- O hero precisa parecer a tela de título de um jogo ("Pressione Start").
- Biblioteca, Métricas, Depoimentos e FAQ estão sem cena (gradiente liso).
- Os novos blocos (barra de XP, quest log, antes/depois, tela de vitória, 404) precisam de moldura e ícones próprios.

## Regras gerais

- PNG, entregar em 1x (tamanho de "Saída") e `@2x`. Eu converto para WebP.
- Mesmo estilo do V6: pixel art limpa de contorno suave, roxo/lilás, azul-céu, creme e dourado. SEM texto, SEM logotipo, SEM personagem (o Nimbo vem dos sprites).
- "alfa": fundo 100% transparente e bordas que se desfazem, sem retângulo nem moldura no limite da imagem.
- Fundos de cena: centro calmo e de baixo contraste, porque o texto fica por cima. Deixe a faixa inferior livre (cerca de 20%) para os cartões.
- Molduras 9-slice: cantos decorados, bordas retas e repetíveis, centro liso de uma cor só. Eu corto em 9 partes no CSS.

Bloco de estilo para colar no início de cada prompt:

> soft stylized pixel-art game illustration, gentle 3-4 tone shading, subtle lilac outline, smooth edges, lilac/sky-blue/cream/gold palette, no text, no logos, no characters

## 1. Tela de título (hero)

| Arquivo                     |       Saída | Prompt                                                                                                                                                                         | Onde usar                               |
| --------------------------- | ----------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| `v7/title/sky.png`          | 1920 × 1080 | Amanhecer épico visto de cima das nuvens, ilha flutuante grande no terço inferior com um pequeno castelo-servidor brilhando, raios de sol, centro superior vazio para o título | Fundo do hero (desktop)                 |
| `v7/title/sky-mobile.png`   | 1080 × 1920 | Mesma cena em retrato, ilha embaixo, céu vazio no meio                                                                                                                         | Fundo do hero (mobile)                  |
| `v7/title/emblem-frame.png` |  1200 × 400 | Faixa de título dourada estilo RPG com asas e gema no centro, centro liso para o texto, alfa                                                                                   | Moldura atrás do título "AWS Lab Quest" |
| `v7/title/press-start.png`  |   640 × 120 | Plaquinha arredondada creme e lilás com brilho nas bordas, centro liso, alfa                                                                                                   | Fundo do botão "Pressione Start"        |

## 2. HUD (barra de XP fixa e painéis)

| Arquivo                  |                    Saída | Prompt                                                                                                             | Onde usar                            |
| ------------------------ | -----------------------: | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| `v7/hud/xp-frame.png`    |                1200 × 96 | Barra horizontal vazia com moldura dourada e gema roxa na ponta esquerda, interior liso escuro, 9-slice, alfa      | Barra de XP fixa no topo             |
| `v7/hud/panel.png`       |                512 × 512 | Painel de diálogo de RPG lilás-escuro com cantos dourados ornamentados, 9-slice, alfa                              | Quest log, FAQ e caixas de diálogo   |
| `v7/hud/panel-light.png` |                512 × 512 | Mesmo painel em pergaminho creme com cantos dourados, 9-slice, alfa                                                | Cartões de benefício e depoimentos   |
| `v7/hud/icons-set.png`   | 1024 × 512 (grade 4 × 2) | Oito ícones: pergaminho de missão, check dourado, cadeado, relógio de areia, espada, escudo, poção azul, baú, alfa | Itens do quest log e do antes/depois |

## 3. Cenas das seções sem fundo

| Arquivo                     |       Saída | Prompt                                                                                                                                                   | Onde usar                   |
| --------------------------- | ----------: | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `v7/scenes/camp.png`        | 1920 × 1080 | Acampamento de aventureiros num platô entre as nuvens ao entardecer, fogueira acesa, troncos para sentar, mural de madeira vazio à direita, centro livre | Depoimentos                 |
| `v7/scenes/inventory.png`   | 1920 × 1080 | Interior de torre-biblioteca mágica com estantes altas nas laterais, livros flutuando, luz de vitral lilás, centro livre                                 | Biblioteca (inventário)     |
| `v7/scenes/trophy-hall.png` | 1920 × 1080 | Salão de troféus com pedestais vazios em degraus, estandartes lilás sem símbolos, luz dourada de cima, centro livre                                      | Níveis e conquistas         |
| `v7/scenes/crossroads.png`  | 1920 × 1080 | Bifurcação de estrada: à esquerda trilha cinza, nublada e com pilhas de papel; à direita trilha ensolarada e florida rumo a um castelo nas nuvens        | Antes/depois dos benefícios |
| `v7/scenes/tavern.png`      | 1920 × 1080 | Interior aconchegante de taverna à noite, quadro de avisos vazio, lanternas, mesas ao fundo desfocadas, centro livre                                     | FAQ                         |

## 4. Transições (portais entre fases)

| Arquivo                      |                    Saída | Prompt                                                                                    | Onde usar                                    |
| ---------------------------- | -----------------------: | ----------------------------------------------------------------------------------------- | -------------------------------------------- |
| `v7/portal/ring.png`         |              1024 × 1024 | Portal circular de energia lilás e dourada, centro transparente, faíscas nas bordas, alfa | Transição entre capítulos (escala no scroll) |
| `v7/portal/sparkles-set.png` | 1024 × 256 (grade 4 × 1) | Quatro estouros de brilho/estrela em tamanhos diferentes, alfa                            | Partículas da transição e do confete         |

## 5. Biblioteca (capas)

| Arquivo                      |     Saída | Prompt                                                                                                                                                                                                                                                                            | Onde usar                                                |
| ---------------------------- | --------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `v7/library/cover-*.png` (6) | 480 × 640 | Capa de livro-grimório, cada uma com cor e símbolo: `cover-compute` (laranja, engrenagem), `cover-storage` (verde, baú), `cover-network` (roxo, constelação), `cover-security` (vermelho, escudo), `cover-data` (azul, cristal), `cover-ai` (rosa, olho estelar), sem texto, alfa | Capa dos cartões da Biblioteca, escolhida pela categoria |

## 6. Vitória, footer e 404

| Arquivo                     |                    Saída | Prompt                                                                                                    | Onde usar                           |
| --------------------------- | -----------------------: | --------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `v7/victory/sky.png`        |              1920 × 1080 | Topo das nuvens à noite com fogos de artifício lilás e dourados, castelo iluminado ao longe, centro livre | Tela de vitória (CTA final)         |
| `v7/victory/chest-open.png` |                768 × 768 | Baú de tesouro aberto com luz dourada e um certificado enrolado saindo, alfa                              | Ao lado do CTA "Criar conta grátis" |
| `v7/footer/cloud-bed.png`   |               1600 × 600 | Nuvem macia em formato de cama com travesseiro e lua pequena acima, alfa, centralizada                    | Base onde o Nimbo dorme no footer   |
| `v7/404/bricks-set.png`     | 1024 × 256 (grade 8 × 2) | Dezesseis blocos de nuvem/servidor em cores lilás, azul, dourado e rosa, estilo tijolo de arcade, alfa    | Mini-jogo da página 404             |

## Checklist de entrega

- 29 arquivos (24 itens + 5 capas a mais da linha `cover-*`), cada um em 1x e `@2x`.
- Pasta: `aws-lab-quest/awlq-landing/public/art/v7/` com as subpastas acima.
- Quando terminar, me avise e eu converto, recorto os 9-slice e libero o Codex.
