# AWS Quest — Assets V3

Lote complementar aos V1/V2. As imagens anteriores continuam em seus pacotes. Este ZIP entrega as artes novas do documento V3 em `awlq-landing/public/art/v3/`. Consulte o manifesto para a contagem e o status de geração.

## Conferência

Abra `catalogo.html` localmente. Os quadros e linhas podem ser selecionados manualmente; sprites animam ao passar o mouse ou marcar Animar. O catálogo respeita movimento reduzido. Os controles de fundo ajudam a verificar transparência e overlays suaves.

`world/world-seam-test.png` é a montagem dos seis fundos, para revisão; não deve ser carregada no site. `footer-compatibility-preview.png` é a prova visual de composição do último mundo com o footer V2; também não vai ao site. Use os seis `world-N.png` individualmente e o footer V2 como camada sobreposta ao final do mundo noturno.

O manifesto registra dimensões, colunas, linhas, frames, duração sugerida, loop, 9-slice, âncoras e SHA-256. O relatório de validação confirma dimensões, quadros preenchidos e emendas de borda por comparação de bytes. A inspeção visual das transições está na montagem.

## Integração dos sprites

Os PNGs são folhas estáticas. Cada célula tem o tamanho informado em `frame_width` e `frame_height`. A posição de um quadro é `-(indice * frame_width)` em X e `-(linha * frame_height)` em Y. Use coordenadas inteiras, `image-rendering: pixelated`, pré-carregamento e pré-decodificação antes de trocar o estado. Evite redimensionar por números fracionados.

Para uma animação de uma linha, desloque X de zero até `-(columns * frame_width)` em `steps(columns)`. Durações são sugestões, não tempo embutido no PNG. Toque sequências sem loop uma vez e retorne ao idle ou à pose final. O boss tem canvas de 384 × 384 por frame e âncora (192,372); o Nimbo de depoimentos usa (64,116) em canvas de 128 × 128. Ajuste efeitos e hitboxes ao estado no app.

A folha de navegação tem 6 colunas × 2 linhas, células 48 × 48. Ordem: certificações, recursos, arena, ranking, depoimentos, idioma. Linha 0 idle; linha 1 hover. A segunda linha é um estado de interação, não continuação de uma animação de 12 frames.

Selecione estados por índice para slots (normal, hover, selecionado), estrelas (cheia, meia, vazia), aspas (abre, fecha), bandeiras (pt-BR, en/UK, es) e dígitos (0–9). Não reproduza esses arquivos automaticamente como loops. O painel de idioma é um único 9-slice reutilizável no menu aberto e no botão fechado.

## Console e overlays

`console-xl.png` tem canvas 1280 × 720 e área preta exata em x=320, y=180, largura=640, altura=360. Posicione o preview HTML sobre esse retângulo, preservando a proporção do conjunto. D-pad, botões e moldura são desenhados na arte; interações são responsabilidade do app.

`screen-scanlines.png` tem 640 × 360 e alfa máximo de 76/255 (aproximadamente 30%). A opacidade já está no PNG: não aplique novamente 30% ao elemento, a menos que queira um efeito ainda mais discreto. A vinheta é do tamanho da tela; repita somente na dimensão nativa ou em múltiplos inteiros.

`loading/fade-clouds.png` preserva alfa suave e `nimbo-shadow.png` tem transparência parcial. Os demais recortes usam alfa binário para manter o pixel nítido. Renderize o véu em camada separada, reduzindo a opacidade durante a revelação; com movimento reduzido, use um fade curto.

## Fundos e painéis

Os fundos têm 1920 × 1400, são opacos, compartilham paleta e recebem correção na faixa de nuvens de 96 px nas bordas. Cada borda inferior é idêntica à superior do próximo mundo; o mesmo arquivo também pode ser repetido verticalmente. Use a ordem 1–6, sem espaçamento, borda ou divisores entre os elementos. O céu e as nuvens foram gerados com as mesmas referências; a ferramenta não expõe controle de semente. A correção final das emendas foi feita no espaço de pixels.

Use `hud-plate` com inset 12, os cartões de avaliações com inset 16 e os outros valores indicados no manifesto. O interior dos slots, molduras de avatar e anel de foco é transparente. Textos, notas, nomes, idiomas e avaliações reais devem ser renderizados em HTML.

## Escopo e origem

Artes geradas com a ferramenta integrada de imagens, usando os prompts e referências do projeto; depois recortadas, ajustadas por vizinho mais próximo, limpas no canal alfa e normalizadas para as medidas pedidas. O conjunto de prompts finais está em `PROMPTS-UTILIZADOS.json`.

Este é um pacote de imagens. Os ajustes de scroll, transições, máquina de estados, dados reais, moderação e API descritos como código no documento V3 continuam sendo tarefas de implementação do aplicativo.
