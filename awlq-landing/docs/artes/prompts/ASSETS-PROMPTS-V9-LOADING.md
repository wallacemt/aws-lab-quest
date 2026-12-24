# Cloud Town V9 — Lote complementar: "onda de nuvens" do loading

Contexto: a tela de loading termina com uma **onda de nuvens que sobe de baixo para cima, cobre a tela, e depois desce revelando o app**. Precisamos de bancos de nuvens densos em 3 camadas (profundidade) e algumas nuvens soltas para voar à frente da onda. **Mesmo estilo do lote V9 já gerado** (pixel art HD, pixel lógico de 3 a 4 px reais, contorno de 1 pixel lógico em tom escuro da própria cor, sem dithering, sem blur, sem texto). Referência de estilo e cores: as nuvens de `sky-near.png` e `sky-mid.png` e as cenas `cloud-day.png` / `podium-plaza.png` que já geramos.

## Regras técnicas (valem para os 4 arquivos)

- PNG sem perda, **com canal alfa real**, nomes exatamente como abaixo.
- Cada banco de nuvens é uma **faixa horizontal que repete perfeitamente na horizontal** (coluna esquerda = coluna direita, sem emenda visível).
- **Anatomia obrigatória do banco:** no topo, o **recorte irregular das nuvens** (cúmulos arredondados, "couve-flor", com volumes grandes e pequenos alternados), TRANSPARENTE acima das nuvens. Abaixo da linha das nuvens, o corpo é **100% opaco e sólido** (preenchimento chapado com poucas faixas suaves de tom, sem detalhes, sem personagens) até a borda inferior. Assim a faixa pode ser empilhada e esticada para baixo com a cor do rodapé.
- A **linha inferior de pixels** da imagem deve ter a cor sólida exata do corpo (sem gradiente nas últimas 40 linhas), para eu continuar com CSS.
- Altura do contorno ondulado: o recorte das nuvens ocupa só os **~40% superiores** da imagem; os ~60% inferiores são corpo sólido.
- Paleta limitada (8 a 12 cores por camada): sombra lilás, tom médio, luz creme. Saturação média, sem neon, sem laranja (o laranja é só do app).
- Sem Nimbo, sem personagens, sem castelos, sem ilhas. Só nuvens.
- Cada camada deve ter **volumes de tamanhos diferentes e fases diferentes** (não pode parecer a mesma imagem deslocada) para o efeito de profundidade funcionar.

## Arquivos

### 1. `cloud-wave-back.png` — 3840 × 1400

Camada mais ao fundo. Nuvens **grandes e lentas**, tom **lilás médio** (corpo ≈ `#b79be6`, luz ≈ `#d7c4f5`, sombra ≈ `#9b7fd1`). Recorte com 5 a 7 volumes grandes por largura.

### 2. `cloud-wave-mid.png` — 3840 × 1400

Camada do meio. Volumes **médios**, tom **lavanda-rosado claro** (corpo ≈ `#d9c6f2`, luz ≈ `#efe2fa`, sombra ≈ `#c3a9e8`). 8 a 11 volumes por largura, com alguns volumes pequenos entre os grandes.

### 3. `cloud-wave-front.png` — 3840 × 1400

Camada da frente (é a primeira a cobrir a tela e a última a sair). Volumes **grandes e arredondados com muito detalhe de luz**, tom **creme-branco** (corpo ≈ `#fff4e2`, sombra ≈ `#e9d9ef`, toque lilás claro ≈ `#d6c4ee`). 6 a 8 volumes por largura. O corpo sólido é creme `#fff4e2`.

Prompt-base para as três (troque só a camada):

> Pixel art HD, horizontal seamless cloud bank strip, 3840x1400, transparent background above the clouds. The top 40% is a bumpy, cauliflower-like cumulus skyline with 1-logical-pixel darker outline, stair-step highlights and soft lilac shading in blocks of pixels, no dithering, no blur. Below the cloud line the image is a fully opaque solid fill of the cloud body colour down to the bottom edge. No characters, no text, no sun, no sky background. Left and right edges tile perfectly. Palette: [cores da camada]. Style matches a cozy 16-bit-style floating-city game ("Cloud Town").

### 4. `cloud-puffs.png` — 2560 × 640 (spritesheet 4 colunas × 1 linha, célula 640 × 640)

Quatro **nuvenzinhas soltas** (sem corpo sólido, totalmente transparentes ao redor) que voarão à frente da onda: tamanhos diferentes, formatos diferentes, tom creme com sombra lilás, contorno de 1 pixel lógico. Cada uma centralizada na sua célula, margem de pelo menos 48 px. Sem rosto, sem Nimbo. (Opcional: a 4ª pode ter dois cúmulos juntos.)

## Checklist de aceite

- [ ] Os 3 bancos repetem na horizontal sem emenda (teste: colocar duas cópias lado a lado).
- [ ] Acima das nuvens é transparente; abaixo, sólido e opaco até a borda.
- [ ] As três camadas têm recortes diferentes e tons distintos (fundo mais escuro, frente mais clara).
- [ ] Nenhum dithering, glow, texto ou personagem.
- [ ] `cloud-puffs.png` tem as 4 nuvens com alfa limpo, sem halo branco.

Onde salvar: mesma pasta do lote V9 (`cloud-town-v9-assets`), crie `05-loading/` com os 4 arquivos.
