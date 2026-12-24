# Lote V10: arte para Oficina dos Labs e Torre do Saber

Mesmo estilo Cloud Town das cenas atuais. Entregue WebP em `public/art/v9/scenes/` com os nomes abaixo. Ao trocar, ajuste `SCENE` em `src/acts/ActLabs.tsx` e `src/acts/ActTower.tsx` e os tokens `--scene-labs-*` e `--scene-tower-*` em `src/acts/acts-labs-tower.css`, amostrando as bordas superior e inferior de cada arte.

Regras comuns:

- Pixel art 16-bit de uma cidade aconchegante nas nuvens, com paleta suave.
- 2752×1536 (16:9 largo), sem texto, logos ou marcas d'água.
- O terço inferior fica calmo para receber a UI.
- Se der, gere também uma versão mobile 1536×2752 com o foco centralizado.

## A) `labs-workshop.webp` (dia)

Na landing, o texto do lab fica à esquerda, a máquina no centro e a quest à direita. O centro da arte precisa acomodar isso.

> Cozy 16-bit pixel art inventor workshop floating on clouds in bright daylight, a large whimsical machine in the center with an input funnel on the left and an output tray on the right, brass gears, pipes with soft steam, workbench with tools and blank scrolls, big round window showing sky, warm wood interior, no text, wide 2752x1536, funnel and tray clearly separated for overlays, lower third calm floor for UI.

## B) `knowledge-tower.webp` (golden hour)

O painel fica à direita no desktop, então o lado esquerdo e o centro carregam a cena.

> Cozy 16-bit pixel art interior of a round library tower above the clouds at golden hour, tall bookshelf wall on the left with colorful blank book spines, cozy armchair with small side lamp in the center, wooden study desk in the foreground-left with an empty space for a stack of cards, tall arched window with warm orange sunset light, dust motes, right third softer and less detailed (UI panel goes there), no text, 2752x1536.

## C) `flashcard-front.webp` / `flashcard-back.webp` (512×320, fundo transparente)

> 16-bit pixel art blank study flashcard, parchment front (second file: soft blue back), slightly rounded corners, subtle cloud emblem in a corner, transparent background, no text.

## D) Nimbo (256×256, fundo transparente, mesmo traço dos sprites atuais)

- `nimbo-tinker`: o Nimbo com uma chave inglesa e óculos de proteção, trabalhando.
- `nimbo-armchair-talk`: sentado numa poltrona, gesticulando como quem explica.
- `nimbo-scroll`: segurando um pergaminho aberto, orgulhoso.
