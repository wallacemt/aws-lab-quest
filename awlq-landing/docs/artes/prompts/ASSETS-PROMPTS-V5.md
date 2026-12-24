# Lote V5 — artes de transição, nuvens e cenas em alta resolução

Documento para você gerar as imagens. O Codex NÃO gera arte: depois que você colocar os arquivos em `public/art/v5/`, ele só aplica cada um onde a coluna "Onde usar" indica.

## Regras gerais (valem para todos os prompts)

- Formato PNG com alfa (fundo transparente onde indicado), gerar no DOBRO do tamanho final e entregar no tamanho final de "Saída" mais uma versão `@2x`.
- Pixel art de contorno limpo no estilo do jogo (roxo/lilás, azul-céu, creme), SEM texto, SEM logotipos, SEM bordas serrilhadas por reamostragem. Nada de upscale de imagem pequena.
- Nuvens: "estilizadas, semi-realistas": volume suave com sombreado em 3 a 4 tons, contorno fraco, sem blocos grandes de pixel. Nada de pixel-art grosso e nada de fotorrealismo.
- Cada transição precisa de bordas superior e inferior que se fundam com o céu do capítulo vizinho (indicado em cada item).

Bloco de estilo para colar no início de cada prompt:

> soft stylized cloud art with gentle 3-4 tone shading, subtle dark-lilac outline, smooth edges, no chunky pixels, game illustration, transparent background, no text, no logos

## Transições entre capítulos (principal problema atual)

| Arquivo                                   |                     Saída | Prompt                                                                                                                                                          | Onde usar                                                                                                                     |
| ----------------------------------------- | ------------------------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `v5/transitions/cloud-bank-wide.png`      |                3840 × 640 | Faixa horizontal de banco de nuvens volumosas, topo recortado em ondas suaves e base que se dissolve em névoa transparente; cores creme, lilás claro e azul-céu | Substituir `clouds/clouds-soft.svg` no `.chapter-stage::after` (`src/styles.css` ~linha 1286), borda de cima de cada capítulo |
| `v5/transitions/cloud-bank-wide-flip.png` |                3840 × 640 | Mesma ideia, composição diferente, nuvens maiores no centro e fiapos nas pontas                                                                                 | Borda de baixo dos capítulos 2, 4, 6 (alternar com o item anterior)                                                           |
| `v5/transitions/mist-fade.png`            |                3840 × 480 | Névoa em gradiente quase transparente com pequenos tufos, sem contorno                                                                                          | Camada entre capítulos, atrás do banco de nuvens                                                                              |
| `v5/transitions/cloud-small-set.png`      | 2048 × 1024 (grade 4 × 2) | Oito nuvens isoladas de tamanhos diferentes, mesmo estilo                                                                                                       | Nuvens flutuantes do parallax (`Scene`/`World`)                                                                               |
| `v5/transitions/sunset-band.png`          |                3840 × 720 | Faixa de céu com gradiente azul para pêssego/lilás, nuvens finas ao longe                                                                                       | Transição cap. 5 → 6 e 6 → 7 (pôr do sol)                                                                                     |
| `v5/transitions/night-band.png`           |                3840 × 720 | Gradiente pêssego → índigo com estrelas pequenas                                                                                                                | Transição cap. 7 → 8 e para o footer                                                                                          |

## Substituições de arte pixelada (qualidade baixa ao ampliar)

Regerar mantendo o mesmo desenho e a mesma composição, em resolução 2× do tamanho atual.
| Arquivo atual | Gerar como | Onde usar |
| --- | --- | --- |
| `v4/hero-sky` (cena do hero) | `v5/hero/hero-sky@2x.png` | `Hero.tsx` |
| `v3/world/world-1..6.png` | `v5/world/world-1..6@2x.png` | `World.tsx`/`Scene.tsx` (mundos dos capítulos) |
| `v4/arena/arena-stage-16x9.png` | `v5/arena/arena-stage-16x9@2x.png` | `Arena.tsx` |
| `v4/cta/cta-scene-16x9.png` | `v5/cta/cta-scene-16x9@2x.png` | `FinalCta.tsx` |
| `v4/footer/footer-night-16x9.png` | `v5/footer/footer-night-16x9@2x.png` | `Footer.tsx` |

## Novos para o CTA final e depoimentos

| Arquivo                            |      Saída | Prompt                                                                                         | Onde usar                                                                           |
| ---------------------------------- | ---------: | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `v5/cta/cta-button-large.png`      |  640 × 160 | Botão grande retrô dourado com relevo, cantos chanfrados, brilho no topo, SEM texto            | Botão principal do CTA final, com hover (brilho) e pressed (afundado) feitos em CSS |
| `v5/cta/cta-title-plate.png`       | 1200 × 360 | Placa de madeira/pedra lilás com moldura ornamentada e centro liso e opaco para texto          | Fundo do bloco de texto do CTA (substitui o retângulo roxo atual)                   |
| `v5/reviews/review-card-large.png` |  560 × 720 | Cartão de pergaminho vertical com moldura lilás, centro liso e área de avatar circular no topo | Fundo dos cartões de depoimento                                                     |
| `v5/reviews/review-card-empty.png` |  560 × 720 | Mesmo cartão em tracejado de pergaminho claro, com baú vazio pequeno no centro                 | Cartão vazio com "Adicionar minha avaliação"                                        |
| `v5/footer/footer-copy-plate.png`  | 1400 × 300 | Placa horizontal de pedra lilás com centro liso e opaco                                        | Fundo do texto do rodapé (substitui o preto translúcido)                            |
| `v5/footer/release-card.png`       |  720 × 420 | Cartão de nota de versão estilo pergaminho com selo lacrado no canto                           | Card de release do rodapé                                                           |
| `v5/footer/dream-bubble.png`       |  480 × 220 | Balão de pensamento em nuvem com 3 bolhas na ponta, centro liso                                | Balão de sonho do Nimbo                                                             |

## Entrega

Gere os arquivos, coloque em `awlq-landing/public/art/v5/` com os nomes acima e avise. O Codex aplica cada um na coluna "Onde usar", mantendo os arquivos antigos como fallback.
