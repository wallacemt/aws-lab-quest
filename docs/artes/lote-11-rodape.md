# Lote V11: arte do rodapé ("Cloud Town à noite")

O rodapé continua a noite do café do Ato 7 (`dusk-cafe`): o visitante "sai" do café e vê a cidade dormindo. Entregue em `public/art/v9/scenes/`.

Regras comuns:

- Pixel art 16-bit no mesmo estilo das cenas V9 e V10, com céu noturno azul-violeta profundo.
- Sem texto, logos ou marcas d'água. Cenários opacos; sprites com fundo transparente.
- A borda superior deve casar com o fundo do Ato 7: começa em malva-escuro (`#b16f89`) e escurece para `#1b1033` em cerca de 15% da altura.
- A faixa inferior (≈ 35% da altura) fica calma e escura: links, logo e créditos ficam ali.

## A) `footer-night.webp` (2752×1100) e `footer-night-mobile.webp` (1536×1800)

> Cozy 16-bit pixel art panorama of a floating cloud town at night seen from a hill, rooftops and small towers silhouetted with many small warm windows (each window a separate, clearly defined lit rectangle so they can be animated), a big crescent moon upper right, sparse twinkling stars, a hot-air balloon and a tiny airship far away, soft cloud bank below the town, a little wooden signpost on the hill in the left foreground with three blank boards, top edge fading from dusty mauve to deep indigo, lower third very calm dark indigo cloud sea for UI text, no text, wide 2752x1100.

A versão mobile é recomposta, não recortada: a cidade concentrada no centro, a lua no alto e a placa à esquerda.

## B) Sprites (fundo transparente)

- `nimbo-sleep-cloud.webp` (256×256): o Nimbo dormindo encolhido numa nuvem pequena, de touca de dormir, com espaço acima para um "Zzz".
- `firefly.webp` (32×32): um vagalume pixelado, com brilho amarelo-esverdeado de 2–3 tons.
- `shooting-star.webp` (192×48): uma estrela cadente com rastro diagonal, que será animada atravessando o céu.

## Coreografia prevista (depois da arte)

- Ao entrar no rodapé, as janelas da cidade apagam uma a uma, como se a cidade fosse dormir. As de quem "ainda estuda" ficam acesas, com um contador real de jogadores.
- O Nimbo boia na nuvem com "Zzz" subindo e acorda dando tchau quando o ponteiro passa por cima.
- Uma estrela cadente atravessa o céu a cada 8–10 s; clicar nela solta "+10 XP".
- Vagalumes vagam sobre a faixa dos links. A placa do morro aponta para Changelog, GitHub e Entrar como hotspots.
- Os links e créditos ficam em colunas (Produto, Projeto, Legal), com a versão do changelog real e o selo "Projeto independente".
