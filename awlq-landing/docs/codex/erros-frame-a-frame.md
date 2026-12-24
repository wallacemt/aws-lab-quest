# Erros da landing — varredura frame a frame (2026-12-20)

Build/preview de produção, Playwright, 375x667, 768x1024, 1365x652, 1920x1080 (109 capturas). Sem overflow horizontal, imagem quebrada nem HTTP ≥ 400 em nenhum tamanho.

## Alta prioridade (legibilidade / quebra visual)

1. **Texto ilegível (escuro sobre escuro)**: cap. 7 "Climb the leaderboard" — subtítulo "My answers earned XP…" e o rótulo "CHAPTER 7 OF 8" quase invisíveis (375, 1365, 1920). Nomes e faixas de XP dos 6 cartões de Níveis ("Level 1…6", "0 to 1,500 XP") cinza-azulado sobre roxo escuro, ilegíveis (375 f19-20, 768 f12, 1365 f14-15, 1920).
2. **Arte de fundo ampliada e borrada/blocada**: fundo do cap. 7 e do trecho Níveis/Conquistas (`v6/bg/ch*` com 836x470, esticado) vira blocos enormes e um feixe dourado gigante (1920 f10-12, 1365 f12). Escala de pixel diferente da arte V7. Regenerar em ≥1920 ou trocar por cena V7.
3. **Níveis**: seis colunas escuras altas e vazias, selos flutuando em alturas diferentes, grande área vazia (1365 f14; 375 f19-20).
4. **Companion (Nimbo fantasma) cobre texto** no canto inferior direito, junto do botão "voltar ao topo": esconde o texto das conquistas e dos cartões da biblioteca (375 f22-31, 768 f12, 14, 18, 1920 f12, 14).
5. **Biblioteca**: todos os cartões usam o mesmo ícone-placeholder listrado; as capas V7 (`v7/library/cover-*`) não são usadas. Texto dos cartões ~9px.
6. **Conquistas com dados fora do padrão**: "Guerreiro da Arena", "Mestre Do Gap", "estudioso incansavel" (minúsculo, sem acento), "Memória de Aço", "Vença" sem acento ("Venca") em UI inglesa; vêm do banco (7 conquistas novas). Correção exige mudar dado de produção: só com confirmação.

## Média

7. **Certificações**: 10 cartões altos em coluna única no mobile = ~7 telas de rolagem (375 f02-09). O grid 4+4+2 deixa a última linha torta no desktop; o bloco não cabe em 1 viewport (1365 f02-04). Título "AWS CERTIFICATIONS" repete "Choose a certification".
8. **Seções de transição vazias**: cap. 2 (1365 f01, 375 f01) só um cartão e o Nimbo num céu vazio; Nimbo grande demais.
9. **Seções sem cena** (gradiente liso): Release notes (1365 f22, 375 f31), topo de Reviews (flat roxo antes da cena), título "Reviews" preto sobre a cidade roxa com subtítulo "0 reviews" cinza quase invisível (375 f32, 1365 f23).
10. **Arena**: barra de vida do boss encostada/coberta pela navegação ao entrar (1365 f11).
11. **Estudo (1365 f05-07)**: console + painel de recursos ocupam ~2 telas; painel lateral passa por baixo da navegação. Texto do Quest log ~8px (todas as larguras).
12. **Faixa creme vazia abaixo do footer** (fim da página em 375, 768, 1365 e 1920).
13. "Open leaderboard ↗" e links teal sobre painel escuro, contraste baixo (1365 f13, 375 f18).

## Baixa / performance

14. **Preloads mortos** no `index.html`: `art/v2/hero/island-desk.webp` e `art/v6/bg/ch1-dawn(.webp|@2x.webp)` não são mais usados pelo hero novo (aviso do Chrome); gastam banda e atrasam o LCP real. Preloadar `v7/title/sky*.webp`.
15. Textos < 10px: "Press Start" (8.8px), códigos das certificações (9.9px), "Practice exams" (9.3px).
16. Barras segmentadas de Stats aparecem vazias (sem valor).
17. A página tem 20.700px de altura no 375 (35 telas). Considerar carrosséis (certificações, biblioteca) no mobile.
