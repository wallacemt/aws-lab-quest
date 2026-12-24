# Análise: pre-stealth.com (dataset) → conceitos para a landing AWLQ

Fonte: `E:\WorkSpace\DESIGN_DATASET\pre-stealth.com` (HTML, CSS 40 KB, 3 scripts de cena, 13 imagens). Nada aqui é para copiar; só os princípios.

## 1. Por que ela funciona (o que o AWLQ não faz hoje)

| Princípio                             | Como pre-stealth faz                                                                                                                                                        | Diagnóstico do AWLQ                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Uma ideia por tela**                | Cada seção diz UMA frase grande (serif 40-72px) e uma cena. Nada de painéis dentro de painéis.                                                                              | Temos 16 seções, cada uma com cartão, subtítulo, lista, botão. Ruído.                         |
| **Uma cena = um capítulo**            | 6 imagens HD (rua, mesa de manhã, fila, arquivo, mapa, café ao entardecer) contam a história na ordem do dia → noite. A imagem É o conteúdo.                                | Usamos wallpapers aleatórios por seção + painéis creme por cima. A arte vira papel de parede. |
| **Continuidade por tempo do dia**     | Manhã → dia → entardecer → noite. A paleta muda gradualmente; nunca há salto de cor.                                                                                        | Cada seção tem fundo e cor próprios, o que gera os "cortes secos".                            |
| **Hero = descoberta interativa**      | O hero é uma rua pixel-art larga; passar o mouse em uma pessoa revela a "carreira" dela; o scroll destaca a certa. Convida a explorar.                                      | Hero é cartão + botão. Sem motivo para interagir.                                             |
| **Coreografia de carga**              | Loader de 1s: linha de progresso + mensagem ("Looking for founders…"), depois a rua entra e o texto aparece em sequência.                                                   | Entrada genérica de fade.                                                                     |
| **Texto revelado palavra a palavra**  | A frase de manifesto acende palavra por palavra conforme o scroll (cinza 20% → tinta). Prende a leitura.                                                                    | Não existe.                                                                                   |
| **Seções "pinadas" (sticky)**         | `file-track`/`m-track`: palco fixo enquanto o scroll avança por fases (log de sinais, medidor sobe 0→91, "1bn careers" conta). O scroll é o controle.                       | Seções passam rolando livres; nada responde ao scroll.                                        |
| **Número grande como herói**          | "1bn" gigante, depois contador "0 careers checked" subindo. Prova social/metria em destaque, não em cartão pequeno.                                                         | Métricas reais (7.238 questões, 57 simulados) estão em 4 cartões pequenos e tímidos.          |
| **Dado "real" mostrado como produto** | Um dossiê com linhas, pílula criptografada, medidor e bandeira. Parece a ferramenta de verdade.                                                                             | Mostramos ilustrações genéricas.                                                              |
| **Nav discreto e vivo**               | Pílula flutuante de vidro (logo, 2 abas segmentadas, 1 botão). Troca para escuro/claro conforme a seção embaixo (`.nav.dark`, `.nav.sky`). Sem barra de progresso gritando. | Nav largo, 5 itens com ícones grandes + barra de progresso minúscula ilegível.                |
| **Tipografia**                        | 2 famílias: serif display (Instrument Serif) + sans neutra (Inter). Escala `clamp()` com salto enorme título/corpo. 1 cor de acento (laranja #ff5a36) usada só no sinal.    | Muitas fontes (pixel + Nunito + mono), cores demais.                                          |
| **Easing único**                      | `cubic-bezier(.2,.7,.2,1)` em quase tudo, 0.5-1.1s; `opacity+translateY` ao entrar (`.up`).                                                                                 | Mistura de easings/steps/animações soltas.                                                    |
| **Fechamento**                        | Cena calma (café ao entardecer, canvas ambiente), 1 frase, 1 botão. Termina em emoção, não em rodapé.                                                                       | Footer carregado, CTA com 3 elementos competindo.                                             |

## 2. Tradução para o AWLQ (mantendo 8-bit, sem copiar)

**Tema narrativo:** "Um dia estudando para a AWS", amanhecer → noite, tudo em **Cloud Town** (cidade nas nuvens). O Nimbo é o guia.

### Estrutura radical proposta (de 16 seções para 7 atos)

| #   | Ato               | Cena                              | Mecânica de scroll                                                                                                                                                                                       | Conteúdo REAL (API `/api/public/landing`)                        |
| --- | ----------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 0   | Loader            | —                                 | linha de progresso + "Carregando Cloud Town…" 1s                                                                                                                                                         | —                                                                |
| 1   | **Hero: a rua**   | `hero-street` (panorama)          | rua entra da esquerda em parallax; prédios acendem em sequência; hover em cada loja revela a função real (Biblioteca, Arena, Ranking, Simulados, Mentor IA, Flashcards) com link para a rota real do app | título + 1 frase + 1 botão "Começar grátis"                      |
| 2   | **Manifesto**     | `desk-dawn` (retrato)             | frase gigante acende palavra a palavra: "Estudar AWS sozinho é PDF solto, sem rotina, sem feedback. Aqui cada prova vira XP."                                                                            | —                                                                |
| 3   | **Números**       | `cloud-day` (céu)                 | palco pinado: o número gigante conta de 0 até o valor real (7.238 questões → 57 simulados → 60 jogadores → 10 certificações), 1 por fase                                                                 | `stats` reais; trocar o grid de 4 cartões por 1 número por vez   |
| 4   | **O app em ação** | `library-hall`, `arena`, `podium` | palco pinado com 3 fases (Estudar / Competir / Evoluir). Mostra a UI real como "dossiê" (mini simulado respondendo, barra do boss, tabela de ranking real top 3)                                         | simulados, arena, leaderboard reais, links diretos às rotas      |
| 5   | **Progressão**    | `trophy-wall`                     | níveis (6, reais) como escada que sobe com o scroll; mural de conquistas centralizado; medalhas reais acendem uma a uma                                                                                  | `levels`, `achievements`                                         |
| 6   | **Depoimentos**   | `notice-board`                    | mural de recados; cartões entram escalonados                                                                                                                                                             | reviews reais (manter área de avaliações e "escrever avaliação") |
| 7   | **Fechamento**    | `dusk-cafe`                       | cena calma, 1 frase, 1 botão, janela laranja acesa; footer mínimo (4 links)                                                                                                                              | —                                                                |

### O que REMOVER (não agrega valor)

- Companion Nimbo flutuante (cobre texto). O Nimbo vive DENTRO das cenas.
- StarField e Marquee decorativo; bloco Benefícios antes/depois (vira o manifesto do ato 2).
- Release notes (vai para o footer como link "Changelog vX.Y.Z").
- Faq separado (vira 3 perguntas curtas dentro do fechamento, ou some).
- Capítulo X de 8 / cartão "chapter-card" em toda seção.
- Painéis creme grandes com sombra dura em volta de tudo; usar UM tipo de painel só onde há dado.
- Certificações em marquee: manter só como faixa pequena no ato 3 ou 4, não seção própria.
- Barra de progresso no nav (usar uma linha fina de 2px no topo da página).

### Nav

Pílula flutuante (glass, 2 px de borda), logo à esquerda, 3 âncoras (App, Progressão, Depoimentos), botão "Começar" à direita. Muda para tema escuro/claro conforme a cena sob ela. Mobile: logo + botão (menu só se necessário).

### Tipografia/cor (proposta)

- Display: serif forte para frases grandes (ex.: Instrument Serif ou similar), uma pixel-font SÓ em rótulos curtos e números (Press Start 2P/Silkscreen ≥ 12px).
- Corpo: sans neutra (Inter/Nunito) 16-18px, contraste ≥ 7:1.
- Acento único: laranja AWS #ff9900 só para o "sinal" (botão, janela acesa, número em destaque). Resto: lavanda/azul-noite.
- Escala: display `clamp(40px, 6vw, 88px)`, h2 `clamp(32px,4.6vw,64px)`, corpo 17px.

### Coreografia do hero (ordem, ~2.2s)

1. 0.0s loader (linha laranja 0→100%).
2. 0.6s loader sai; rua em parallax desliza 40px.
3. 0.8s título entra (opacity+translateY 24px, easing `.2,.7,.2,1`, 0.9s).
4. 1.2s lojas acendem da esquerda para a direita, 120ms de intervalo, janela laranja acende por último.
5. 1.6s botão "Começar" sobe; Nimbo cruza a rua.
6. Depois: dica "passe o mouse nas lojas" (mobile: toque). Sem animações em loop agressivas.

### Alinhamento (regra geral)

Grade única de 12 colunas, largura de leitura 1120px, tudo centralizado no eixo; cada ato tem: [rótulo curto] [frase gigante] [cena] [1 CTA]. Nada solto, nada sobreposto.

## 3. Resumo técnico das mecânicas (para a implementação futura)

- Sticky stage: `.track{height:300vh}` + `.stage{position:sticky;top:0;height:100svh}`; progresso = `scrollY / (track - vh)` divide em fases (IntersectionObserver/ScrollTrigger já existe via GSAP).
- Reveal por palavra: quebrar a frase em `<span class=w>`, acender com progresso do scroll.
- Hover/toque em hotspots: botões absolutos em % sobre a imagem (como `.sp-hot`), com tooltip `role=status aria-live=polite`.
- Contador: easing do valor com o progresso da fase; `prefers-reduced-motion` mostra o valor final.
- Nav tema: IntersectionObserver nas seções com `data-nav="dark|light"`.
- Tudo respeita `prefers-reduced-motion`.
