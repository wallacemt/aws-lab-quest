# Lote — emblemas dos níveis de XP (mesma migração das conquistas)

## A ideia do app (para guiar a arte)

AWS Quest transforma o estudo para certificações AWS em um jogo: o usuário responde questões, faz simulados e labs, ganha XP e sobe de nível. A mascote é o **Nimbo**, uma nuvem roxa-clara com raio laranja na cabeça, que acompanha a jornada. O mundo é feito de ilhas flutuantes, trilhas de pedra e céus que mudam do azul ao pôr do sol. Os emblemas de nível precisam passar **sensação de evolução**: cada nível parece claramente mais raro, mais brilhante e mais poderoso que o anterior, sem perder a mesma família visual.

## Estado atual (banco/prod)

Tabela `LevelBadge` (6 níveis), imagem em `badges/level-N.jpg` no Storage (JPG, com fundo). Níveis e faixas de XP (de `LEVELS` no app):
| Nível | Nome | XP | Tom |
| ---: | --- | --- | --- |
| 1 | Recruta | 0 a 1.499 | base |
| 2 | Cadete | 1.500 a 4.499 | base-mid |
| 3 | Explorador | 4.500 a 11.999 | mid |
| 4 | Especialista | 12.000 a 27.999 | mid-top |
| 5 | Guardião AWS | 28.000 a 59.999 | top |
| 6 | Lendário | 60.000+ | legendary |

## Regras gerais (todos os prompts)

- PNG com alfa, **fundo 100% transparente**, 1024 × 1024 (e versão 512 × 512). Nada de JPG.
- Emblema único centralizado, sem moldura quadrada, sem texto, sem letras, sem números, sem logotipos.
- Mesma família: contorno escuro limpo, luz vinda do alto-esquerda, pixel art refinado de alta resolução (sem blocos grandes), brilho de borda sutil.
- Progressão visual obrigatória: nível 1 simples e fosco, nível 6 dourado, radiante e com coroa/asas. Cada nível acrescenta UM elemento novo sobre o anterior (ver tabela).
- O Nimbo aparece **apenas** nos níveis 5 e 6 (como detalhe), para não repetir a mascote seis vezes.

Sufixo para colar em TODOS os prompts:

> isolated single emblem, fully transparent background, no backdrop, no frame, no square canvas, no text, no letters, no numbers, no logos, centered, crisp clean edges, high resolution 1024x1024, consistent badge family across the set, light from top-left

## Prompts

| Arquivo              | Nível        | Prompt (colar com o sufixo)                                                                                                                                                                                        |
| -------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `levels/level-1.png` | Recruta      | pixel-art rank emblem, humble bronze-and-slate shield with a single small cloud and one star, matte finish, simple silhouette, beginner recruit insignia, calm blue-gray palette                                   |
| `levels/level-2.png` | Cadete       | pixel-art rank emblem, polished silver shield with cloud and two small wings, subtle teal glow, cadet insignia, slightly ornate border, clean cool palette                                                         |
| `levels/level-3.png` | Explorador   | pixel-art rank emblem, compass-rose medallion over a cloud and floating island silhouette, emerald and gold accents, explorer insignia, moderate glow                                                              |
| `levels/level-4.png` | Especialista | pixel-art rank emblem, hexagonal gold-trimmed badge with circuit-and-server motifs inside a cloud, purple and cyan gemstone center, specialist insignia, strong rim light                                          |
| `levels/level-5.png` | Guardião AWS | pixel-art rank emblem, ornate winged guardian crest, large lavender shield with cloud core and lightning bolt, small crowned Nimbo cloud mascot peeking at the top, gold filigree, bright aura                     |
| `levels/level-6.png` | Lendário     | pixel-art legendary emblem, radiant golden cloud-dragon crest with outspread wings, jeweled crown on top, crowned Nimbo cloud mascot in the center, rainbow-gold halo, floating sparkles, most majestic of the set |

## Dados e textos (para a landing e o app)

Hoje os textos dos níveis estão duplicados na landing. A landing já deve ler níveis da rota pública. Ao trocar as imagens, **não** mude nome, faixas de XP nem `tone`: só `imageUrl`/`supabasePath` em `LevelBadge`.

## Como aplicar (mesma migração das conquistas)

1. Você gera os 6 PNGs e coloca em `awlq-landing/public/art/v5/levels/level-N.png` (e `512/`).
2. Eu aplico na landing e testo contra o banco local.
3. Upload no Storage do app (`badges/level-N.png`) e atualização de `LevelBadge.imageUrl`/`supabasePath` em **produção**: só depois da sua confirmação explícita e com o MCP admin autenticado (hoje 401). Os JPGs antigos ficam como backup até validar.
