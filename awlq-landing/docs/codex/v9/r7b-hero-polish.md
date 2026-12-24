# Rodada 7b — Polimento do Ato 1 (feedback do dono)

Run NÃO interativo: não pergunte, continue sobre o existente, sem commit/push. PRIMEIRO leia por inteiro `docs/codex/v9/00-BRIEF.md` (regras permanentes, inclusive a barra de qualidade: os DETALHES decidem e criatividade com critério) e `docs/codex/v9/RELATORIO-r7.md` (o que existe). Depois leia `src/acts/Act1Street.tsx`, `src/acts/acts.css`, `src/acts/shared/*`, `src/components/Nav.tsx`, `src/i18n/*` (pt-BR, en, es) e `src/App.tsx`.

O dono viu o Ato 1 no navegador e pediu os 7 ajustes abaixo. Resolva todos, com acabamento de produto final. Escopo: só estes pontos; não crie os demais atos.

## 1. Seletor de idioma próprio (hoje é `<select>` nativo)

Substitua por um componente `LangMenu` (`src/components/LangMenu.tsx`), estilizado no sistema V9:

- Botão-pílula 44px de altura: mini bandeira-glifo NÃO (sem emoji/bandeira); use o código em pixel 12px (`PT`, `EN`, `ES`) + chevron SVG que gira 180° ao abrir. Fundo `rgba(255,246,230,.1)`, borda 1px `rgba(255,246,230,.22)`, hover mais claro, focus-visible anel `--signal`.
- Popover (listbox) que abre para baixo alinhado à direita, painel de vidro escuro (`rgba(18,10,42,.92)` + blur), raio 16px, sombra suave, 3 opções com o NOME do idioma por extenso no próprio idioma ("Português", "English", "Español") + código à direita; opção atual com ponto `--signal` e `aria-selected`. Animação de abrir: `opacity + translateY(-6px) + scale(.98)` em `--d-1` com `--ease`.
- Acessível: `role="combobox"`/`listbox` correto (ou `menu` com `menuitemradio`), abre com Enter/Espaço/ArrowDown, navega com setas, Home/End, Esc fecha e devolve o foco ao botão, Tab fecha, clique fora fecha, tipo-à-frente opcional. `lang` em cada opção. Persistência continua pelo `setLang` existente.
- Em tema `light` do nav o botão e o popover continuam legíveis (herdam tokens do nav).

## 2. Header organizado

Hoje só aparece "Reviews" porque as âncoras `#app`/`#progressao` ainda não existem; parece bug. Reorganize o Nav:

- Estrutura fixa em 3 zonas: esquerda = logo + wordmark; centro = links; direita = `LangMenu` + CTA.
- Os links do centro NUNCA aparecem sozinhos nem somem de forma aleatória. Liste sempre os 4 destinos finais do plano: "O app", "Números", "Progressão", "Depoimentos" (ids `#app`, `#numeros`, `#progressao`, `#depoimentos`). Enquanto o alvo não existir na página (atos 3–6 ainda não implementados), o link aponta para o primeiro destino existente mais próximo? NÃO: renderize-o como item **desabilitado** (`aria-disabled="true"`, opacidade .45, sem href, `title` "em breve" apenas em dev) — a barra mantém o mesmo desenho agora e depois. Exceção: se preferir, use uma constante `NAV_LINKS` com flag `ready` calculada por `document.getElementById` no mount + `MutationObserver` leve, e documente no relatório.
- Link ativo: indicador deslizante (pílula/linha de 2px `--signal`) que se move entre os links com `transform` (um elemento só, medido por refs), `--d-2`.
- Largura `min(1040px, 100% - 24px)`, gap consistente (múltiplos de 8), tudo alinhado ao eixo vertical central (altura 56px; itens 40px). Wordmark "AWLQ" mantém, logo 28px.
- Mobile (≤ 640px): logo + `LangMenu` compacto (só o código) + CTA curto ("Começar"/"Start"/"Empezar"). Sem links.

## 3. CTA mais convidativo (sem exagero)

Primário "Começar grátis" do hero e do nav (mesmo componente `CtaButton` em `src/acts/shared/CtaButton.tsx`):

- Corpo laranja `--signal` com gradiente sutil (topo +6% luminosidade), borda inferior 4px mais escura (`--signal-d`, efeito "botão de console") que faz o botão afundar 3px no `:active`.
- Brilho que varre (shine): faixa diagonal translúcida atravessa o botão UMA vez a cada ~5s e no hover (não em loop contínuo agressivo; pause quando fora da viewport e em reduced-motion).
- Ícone: seta pixel `→` (SVG 16px, não glifo) à direita que desliza 4px no hover. Opcional: pequeno raio do Nimbo à esquerda? Não; mantenha limpo.
- Hover: sobe 2px, sombra laranja difusa (`0 10px 28px rgba(255,153,0,.38)`), cursor do projeto. Focus-visible anel duplo (`--night` interno 2px + `--signal` externo 3px).
- Micro-interação de pressão com `transform`, 120ms. Alvo 52px de altura (hero) / 44px (nav). Texto em pixel 12px com `text-shadow: 0 1px 0 rgba(255,255,255,.35)` apenas se melhorar a leitura (meça contraste `--ink` sobre o laranja ≥ 7:1).
- Secundário "Já tenho conta": link com sublinhado animado (linha 2px que cresce da esquerda), seta sutil.

## 4. Tooltip dos hotspots (reprojetar)

Problemas: em lojas altas o balão encosta/estoura no topo e cobre a fachada; o visual é um retângulo escuro sem personalidade.

- **Posicionamento inteligente**: calcule o espaço disponível acima e abaixo do hotspot dentro da viewport (e abaixo do nav: reserve 88px no topo). Prefira acima; se `espaço acima < altura do balão + 16px`, posicione ABAIXO (seta invertida). Faça clamp horizontal a 12px das bordas com a seta continuando apontando para o hotspot. Nunca cubra o próprio título/CTA: se colidir com `.act-street-copy`, vire para baixo ou desloque. Recalcule em resize e ao abrir. Um único componente de tooltip (portal ou irmão no wrapper), não 7 absolutos.
- **Visual**: card em "vidro papel": fundo `linear-gradient(180deg, rgba(36,20,70,.96), rgba(18,10,42,.96))`, borda 2px `rgba(255,246,230,.28)` com cantos "pixel" (box-shadow em degraus de 2px ou `clip-path` de canto cortado), faixa fina superior de 3px `--signal`. Conteúdo: ícone do sprite (40px, `Icon`) numa moldura quadrada `rgba(255,153,0,.14)` à esquerda; à direita título em pixel 12px cor `--paper` (maiúsculas, tracking .06em), descrição Nunito 15px/1.45 `--paper` a 88%; rodapé com "Abrir →" em `--signal` 12px pixel. Contraste ≥ 7:1 (meça). Largura `min(300px, 100vw - 24px)`.
- Entrada: `opacity + translateY(8px) + scale(.97)` em 180ms; saída 120ms. Seta com 10px rotacionada. Sem tremor ao mover entre hotspots (transição de posição suave de 160ms quando troca de loja; sem reaparecer do zero).
- Toque (mobile) continua com o cartão fixo na base: aplique o mesmo visual.

## 5. Destaque do número de questões + count-up

- O número real (`stats.questions`) vira o ponto focal do subtítulo: dentro da frase, envolto em uma **fita** (ribbon): pílula/faixa inclinada -1.5° com fundo `--signal` (ou `--night` com texto `--signal`; escolha pelo melhor contraste e harmonia com o título), pontas em "V" (cauda de fita, via `clip-path` ou pseudo-elementos), número em pixel 14–16px (`tabular-nums`), leve sombra `0 3px 0 rgba(0,0,0,.18)`. Rótulo complementar curto fora da fita ("questões para praticar").
- **Count-up** ao entrar (sincronizado com a coreografia: começa quando o subtítulo aparece, ~1,0 s, dura ~1,6 s, `easeOutCubic`), usando o `CountUp` existente (sem re-render por frame, `toLocaleString(locale)`, largura fixa via `min-width` em `ch` para não tremer a frase). Ao terminar, um brilho (shine) rápido atravessa a fita. Reduced-motion: valor final direto, sem shine. Se `stats` ausente: sem fita, frase honesta sem número.
- Se também houver `simulados`, mostre apenas UMA fita (questões) — não polua.

## 6. Transição "mágica" para a próxima seção

Objetivo: o usuário NÃO deve perceber onde o hero termina e a próxima seção começa; deve parecer que a cena se dissolve numa névoa que vira o fundo seguinte.

- Crie `src/acts/shared/TimeBridge.tsx` reutilizável (será usado entre todos os atos): recebe `from`/`to` (cores ou nomes de hora: `dawn|day|golden|dusk|night`) e renderiza uma faixa de ~28–40svh posicionada com margem negativa sobrepondo o fim do ato anterior e o início do próximo, `pointer-events: none`, sem corte. Composição em camadas:
  1. **Gradiente de névoa** da cor exata de saída do ato anterior (amostre o rodapé do hero) até a cor EXATA de entrada da seção seguinte (leia o `background-color`/gradiente real do topo da primeira seção do `Journey`; se for variável, use um token CSS que a próxima seção também consuma, `--bridge-1`, para garantir igualdade matemática). Use 6–8 paradas com easing (não 2 paradas lineares, que mostram faixa).
  2. `blend-dawn-day.webp` (ou o blend da hora correspondente) com `mask-image: linear-gradient(transparent, #000 35%, #000 65%, transparent)` e `opacity ~.6`, para dar a textura pixel de horas do dia sem aresta.
  3. `sky-near.webp` e `sky-mid.webp` (alfa) subindo/descendo com parallax e **crossfade** por scroll (movimento oposto, 0,25× e 0,5×), de modo que nuvens "atravessam" a emenda.
  4. Partículas/poeira de luz: 8–12 pontos pixel 2–3px (`--paper`/`--signal` a 40–70% opacidade) flutuando devagar (CSS transform/opacity, atrasos variados, 8–14s), desligados em reduced-motion. Discretos: o efeito é a magia sem virar glitter.
- Scroll-driven: com `quickTo` (sem scrub pesado), a rua do hero faz fade-out + leve subida enquanto a névoa sobe; o conteúdo da próxima seção entra com `opacity+translateY` ao cruzar 20% da viewport (usar o reveal padrão do briefing).
- Critérios de aceite: (a) em captura estática a 100% de zoom não existe linha/degrau visível entre hero e seção seguinte; (b) nenhuma cor sólida chapada ocupando >120px de altura na emenda; (c) a transição funciona de 390 a 1920 de largura, descendo e subindo o scroll; (d) em reduced-motion vira um fade estático de mesma geometria.
- Remova o `.act-bridge-art` antigo se o `TimeBridge` o substituir (grep para limpar CSS morto).

## 7. Logo AWS dentro do título

Arquivo pronto: `/art/v9/brand/aws-logo.png` (e `.webp`), fundo transparente, 572×343, texto "aws" escuro + curva laranja (smile) embaixo. No título do hero "Study AWS by _playing._" (e nas versões pt-BR/es), troque APENAS a palavra "AWS" pela marca, inline, no fluxo do texto:

- Componente `AwsMark`: `<img>` com `alt="AWS"` (ou `<span role="img" aria-label="AWS">`), altura `0.86em`, `vertical-align` ajustado para que o "aws" caia na linha de base da fonte serif e o smile desça abaixo dela sem colidir com a linha seguinte (ajuste fino com `translateY` em `em`; confira visualmente com 3 tamanhos de fonte). `margin-inline: .06em .1em`. `width:auto`, com `width/height` intrínsecos para evitar CLS.
- A marca é escura (#232f3e) e a curva laranja: mantenha a cor original (é a marca); garanta contraste contra o fundo claro do céu. Não distorça, não gire, não recolora.
- Texto continua selecionável/lido por leitores de tela como "AWS". `text-wrap: balance` não pode quebrar a linha logo depois da marca de forma feia: envolva "AWS by" com `white-space: nowrap`.
- Entrada: a marca entra junto com a linha do título; o smile "desenha" da esquerda para a direita (`clip-path: inset(0 100% 0 0)` → `inset(0)` aplicado só na parte do smile exigiria sprite separado; alternativa simples e aceitável: a marca inteira faz `opacity+translateY` e o smile ganha um brilho que passa 1x depois). Escolha a opção mais limpa, sem hack frágil.
- Mantenha o rótulo pixel "CLOUD TOWN · AWS LAB QUEST" como está.

## Detalhes que contam (confira todos antes de entregar)

- Em 390, 768, 1440 e 1920: sem sobreposição entre nav, título, fita, CTAs e Nimbo; nada cortado; sem scroll horizontal; sem CLS.
- Estados completos (hover/focus/active/disabled) em `LangMenu`, links do nav, `CtaButton`, hotspots, tooltip.
- Todos os textos novos nas 3 línguas (`pt-BR`, `en`, `es`).
- Cursor customizado (`data-cursor="pointer"`) nos clicáveis novos.
- Nenhum valor mágico solto: use tokens; ids/classes novos sob `.v9`.
- Remova CSS/JS morto que ficar para trás (grep).

## Entrega

`bun run lint` e `bun run build` com saída real. Atualize `docs/codex/v9/RELATORIO-r7b.md`: arquivos alterados, decisões (principalmente como o `TimeBridge` obtém as cores e como o tooltip decide acima/abaixo), tabela de contrastes medidos (tooltip, CTA, fita, nav), e lista "o que o dono deve conferir no navegador". Se não conseguiu algo, diga.
