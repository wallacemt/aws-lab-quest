# Lote V6 — fundos por capítulo, nuvens com alfa, flashcards, mural de depoimentos

Documento para você gerar as imagens. O Codex NÃO gera arte: depois que você colocar os arquivos em `public/art/v6/`, ele só aplica cada um onde a coluna "Onde usar" indica. Níveis e conquistas continuam em `LEVEL-PROMPTS-V1.md` e `ACHIEVEMENT-PROMPTS-V2.md`.

## Por que este lote

- O fundo do app inteiro virou um azul chapado e as faixas de nuvem aparecem como retângulos com borda dura.
- O capítulo de flashcards é fraco e não mostra o valor do recurso.
- O mural de depoimentos precisa de papéis e fita para ficar como a referência (notas coladas).

## Regras gerais

- PNG, entregar em 1x (tamanho de "Saída") e `@2x`. Eu converto para WebP; não precisa gerar WebP.
- Estilo do jogo: pixel art limpa de contorno suave, roxo/lilás, azul-céu, creme e dourado. SEM texto, SEM logotipo, SEM personagem (exceto onde indicado).
- Nuvens: volume suave com sombreado em 3 a 4 tons, contorno fraco, sem blocos grandes de pixel, sem fotorrealismo.
- Onde diz "alfa": fundo 100% transparente e bordas que se desfazem em transparência. Nada de retângulo, moldura ou borda reta no limite da imagem.
- Fundos de capítulo: sem objeto no centro. O texto da landing fica por cima, então o centro deve ser calmo e de baixo contraste.

Bloco de estilo para colar no início de cada prompt:

> soft stylized pixel-art sky illustration, gentle 3-4 tone shading, subtle lilac outline, smooth edges, game background, no text, no logos, no characters

## 1. Fundos de capítulo (um por capítulo, substituem o azul chapado)

Cada um com 3 camadas opcionais (`-far`, `-mid`, `-near`) para parallax. Se preferir uma imagem única, entregue só a base e eu aplico drift lento.
| Arquivo | Saída | Prompt | Onde usar |
| --- | ---: | --- | --- |
| `v6/bg/ch1-dawn.png` | 1920 × 1080 | Amanhecer: céu azul-claro para pêssego no horizonte, nuvens finas e distantes, sol baixo atrás das nuvens | Capítulo 1 (hero e abertura) |
| `v6/bg/ch2-day.png` | 1920 × 1080 | Dia aberto: azul vivo, nuvens médias espalhadas, feixes suaves de luz | Capítulo 2 (Certificações) |
| `v6/bg/ch3-study.png` | 1920 × 1080 | Céu lilás-azulado com ilhas flutuantes pequenas e distantes, cartuchos de jogo flutuando ao longe, clima de foco | Capítulo 3 (Estudar) |
| `v6/bg/ch4-review.png` | 1920 × 1080 | Lilás suave com cartas de flashcard flutuando em tamanhos diferentes, muito desfocadas, partículas de brilho | Capítulo 4 (Errar e revisar / Flashcards) |
| `v6/bg/ch5-arena.png` | 1920 × 1080 | Céu de tempestade roxo com raios distantes e nuvens carregadas nas bordas, centro mais claro | Capítulo 5 (Arena) |
| `v6/bg/ch6-levels.png` | 1920 × 1080 | Final de tarde dourado, nuvens com borda alaranjada, ilhas em degraus subindo ao longe | Capítulo 6 (Níveis e conquistas) |
| `v6/bg/ch7-dusk.png` | 1920 × 1080 | Crepúsculo rosa e lilás com primeiras estrelas, nuvens rosadas | Capítulo 7 (Biblioteca, depoimentos) |
| `v6/bg/ch8-night.png` | 1920 × 1080 | Noite índigo estrelada, nuvens lilás iluminadas por baixo, lua pequena | Capítulo 8 (CTA e footer) |

## 2. Nuvens com alfa (substituem as faixas retangulares)

| Arquivo                    |                     Saída | Prompt                                                                                              | Onde usar                             |
| -------------------------- | ------------------------: | --------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `v6/clouds/bank-day.png`   |                3840 × 640 | Banco de nuvens volumosas, topo em ondas, base dissolvendo em transparência, creme/lilás/azul, alfa | Transição entre capítulos do dia      |
| `v6/clouds/bank-dusk.png`  |                3840 × 640 | Mesmo banco em tons rosa e lilás, alfa                                                              | Transição cap. 6 → 7                  |
| `v6/clouds/bank-night.png` |                3840 × 640 | Mesmo banco em tons índigo e lilás, alfa                                                            | Transição cap. 7 → 8 e topo do footer |
| `v6/clouds/puffs-set.png`  | 2048 × 1024 (grade 4 × 2) | Oito nuvens isoladas de tamanhos e formas diferentes, alfa                                          | Nuvens flutuantes do parallax         |
| `v6/clouds/wisps-set.png`  |  2048 × 512 (grade 4 × 1) | Quatro fiapos longos e finos de nuvem, alfa                                                         | Camada distante do parallax           |

## 3. Flashcards (capítulo "Errar e revisar")

| Arquivo                         |      Saída | Prompt                                                                                                                                  | Onde usar                                   |
| ------------------------------- | ---------: | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `v6/flashcards/card-front.png`  |  640 × 880 | Carta de jogo vertical com moldura dourada e lilás, centro liso creme para a pergunta, ícone de interrogação pequeno no topo, SEM texto | Frente da carta (vira ao passar o mouse)    |
| `v6/flashcards/card-back.png`   |  640 × 880 | Mesma carta, verso com centro liso claro e ícone de check/estrela no topo, SEM texto                                                    | Verso da carta                              |
| `v6/flashcards/card-stack.png`  | 1280 × 960 | Pilha de 5 cartas levemente desalinhadas, alfa                                                                                          | Pilha atrás da carta principal              |
| `v6/flashcards/brain-spark.png` |  512 × 512 | Pequeno cérebro-nuvem com faíscas, símbolo de memória, alfa                                                                             | Ícone do benefício "memória de longo prazo" |
| `v6/flashcards/repeat-loop.png` |  512 × 512 | Seta circular dourada com pequenas cartas, símbolo de repetição espaçada, alfa                                                          | Ícone do benefício "repetição espaçada"     |
| `v6/flashcards/target-miss.png` |  512 × 512 | Alvo com flecha perto do centro e um X pequeno ao lado, símbolo de revisar erros, alfa                                                  | Ícone do benefício "foco nos erros"         |

## 4. Mural de depoimentos (estilo notas coladas)

| Arquivo                   |       Saída | Prompt                                                                                                            | Onde usar                               |
| ------------------------- | ----------: | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `v6/wall/note-cream.png`  |   640 × 560 | Nota de papel creme levemente girada, canto levemente dobrado, centro liso para texto, sem texto, alfa nas bordas | Fundo do cartão de depoimento           |
| `v6/wall/note-lilac.png`  |   640 × 560 | Mesma nota em lilás claro                                                                                         | Alternância de cores                    |
| `v6/wall/note-sky.png`    |   640 × 560 | Mesma nota em azul-céu claro                                                                                      | Alternância de cores                    |
| `v6/wall/note-peach.png`  |   640 × 560 | Mesma nota em pêssego                                                                                             | Alternância de cores                    |
| `v6/wall/tape.png`        |    320 × 96 | Pedaço de fita adesiva translúcida, levemente girada, alfa                                                        | Topo de cada nota                       |
| `v6/wall/note-empty.png`  |   640 × 560 | Nota tracejada clara com um pequeno baú aberto, sem texto, alfa                                                   | Cartão "Seu bilhete poderia estar aqui" |
| `v6/wall/modal-frame.png` | 1920 × 1080 | Moldura de céu noturno com cantos ornamentados em dourado/lilás e centro transparente                             | Borda do modal "Abrir mural"            |

## 5. Bloco de CTA e footer (só se o contraste continuar ruim)

| Arquivo                         |      Saída | Prompt                                                                                                 | Onde usar                                 |
| ------------------------------- | ---------: | ------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| `v6/footer/copy-plate-dark.png` | 1200 × 280 | Placa de pedra lilás ESCURA com moldura dourada e centro liso índigo (texto claro por cima), sem texto | Texto de copy do footer com bom contraste |

## Checklist de entrega

- 8 fundos de capítulo, 5 imagens de nuvem, 6 de flashcard, 7 do mural, 1 do footer: 27 arquivos, cada um com `@2x`.
- Não gerar fundo cinza/branco onde diz alfa. Verificar com o fundo xadrez antes de enviar.
