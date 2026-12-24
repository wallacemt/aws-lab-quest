# Fase A — correção do hero (tela de título)

Contexto: leia `docs/codex/fase-a.md`, `src/sections/Hero.tsx` e os trechos de `.hero*` em `src/styles.css`. Sem commit/push, sem editar imagens, bun, pt-BR. Direção: pixel art 8-bit, `image-rendering: pixelated`.

Problemas vistos em capturas (375x667, 768x1024, 1365x652, 1920x1080):

1. O texto de fala do Nimbo ("Hi! I'm Nimbo...") fica sobre a borda superior do `emblem-frame`, em branco sobre céu claro, ilegível em 375/768. A moldura dourada está vazia e o sprite do Nimbo cobre o centro dela.
2. O título "AWS Lab Quest" fica sem hierarquia clara em relação à fala; em 1920 tudo fica pequeno e longe das bordas.
3. O botão "Press Start" fica em cima do castelo/ilha em 375 e 768, cortado ou sobreposto.
4. O Nimbo é pequeno demais em 1920 e cobre a moldura em 1365.

Corrigir:

- O título "AWS Lab Quest" fica DENTRO do `emblem-frame` (texto HTML centralizado, fonte pixel, contraste alto, `clamp()` para caber sem quebrar feio em 320px).
- A fala do Nimbo vai para um balão próprio (painel `v7/hud/panel-light` 9-slice, centro opaco, texto escuro) ABAIXO do emblema e ACIMA da ilha, ou ao lado do Nimbo em telas largas; nunca sobre a moldura ou sobre o céu.
- O Nimbo fica ao lado da ilha, nunca cobrindo a moldura nem o botão.
- O botão "Pressione Start" fica abaixo da ilha, numa zona livre, sem tocar o castelo, com área de toque ≥ 44px.
- Tudo cabe em 100svh sem rolagem interna em 375x667, 768x1024, 1365x652 e 1920x1080 (em 1365x652 a altura é a restrição: use `clamp()` e unidades `svh` nos tamanhos da ilha e do emblema).
- Em 1920x1080 aumentar proporcionalmente (emblema, ilha, Nimbo) para não ficar pequeno no vazio.
- Mantenha LCP (imagem do céu/ilha eager + high priority) e `prefers-reduced-motion`.

Aceite: `bun run lint` e `bun run build` sem erros, saída real colada, e lista dos arquivos alterados. Não rode preview nem Playwright (eu valido).
