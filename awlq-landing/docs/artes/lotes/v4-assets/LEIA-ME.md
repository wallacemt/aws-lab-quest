# AWS Quest — Assets V4

27 PNGs de produção para complementar V1, V2 e V3. Copie `awlq-landing/public/art/v4/` para o projeto. Os pacotes anteriores continuam válidos e não foram substituídos.

Abra `catalogo.html` para visualizar as cenas, escolher quadros e animar os sprites. As composições em `previas/` e as faixas em `referencias-emendas/` são materiais de conferência; não são arquivos de produção. O manifesto usa o nome `manifest.json`, conforme o V4, com dimensões, colunas, linhas, frames, alfa e SHA-256.

## Cenas responsivas

Use os arquivos desktop e portrait por breakpoint, preservando a proporção nativa. O loading também possui versão ultrawide de 2560 × 1080. Evite `cover` quando for essencial exibir todos os objetos: ele pode cortar uma arte completa mesmo que o PNG esteja correto. Use uma área com a mesma proporção, `contain` ou ajuste o layout e o fundo no aplicativo.

O nome `footer-night-16x9.png` foi mantido como solicitado; seu tamanho é **1920 × 540**, conforme a tabela do documento. A versão portrait do footer tem 768 × 640. As versões portrait das cenas maiores têm 768 × 1344.

Os cenários são opacos. Boss, Nimbo, HUD e textos entram como camadas separadas. As colunas, portal e baú foram conferidos visualmente; o catálogo permite abrir os PNGs completos. Preserve as áreas livres para títulos, painéis e personagens na implementação.

## Emendas

A arena recebe no topo os 96 px inferiores do mundo 4 do V3; sua base recebe os 96 px superiores do mundo 5. O topo do CTA usa os 96 px inferiores do mundo 5. O footer recebe no topo os mesmos 96 px da base do CTA correspondente. As faixas são idênticas pixel a pixel; em portrait a faixa do V3 foi ajustada à largura 768 por vizinho mais próximo.

As faixas de referência estão incluídas para conferência. Em `previas/cta-footer-*.png`, o CTA e o footer aparecem empilhados. Monte as imagens sem gap, borda ou espaçamento entre as seções. A transição entre a faixa compartilhada e o cenário continua visível como camadas de nuvens; ajuste a sobreposição do layout se necessário.

`story/trail-loop.png` possui primeira e última linha idênticas e pode repetir em Y. Evite escalas fracionadas para manter o encaixe dos pixels.

## Sprites e âncoras

As folhas têm uma linha, com largura igual a `frame_width × columns`. Selecione quadros usando coordenadas inteiras. Para animação, desloque X até `-(frame_width × columns)` em `steps(columns)`, usando a duração sugerida no manifesto. Reduza ou remova animação quando o usuário preferir movimento reduzido.

- Nimbo coroado: 8 quadros de 192 × 192, âncora (96,180).
- Nimbo dormindo: 6 quadros de 128 × 128, âncora (64,116), loop lento. Os Z são o efeito de sono solicitado.
- Nimbo voando: 8 quadros de 128 × 128, âncora (64,116).
- Props: 6 células de 192 × 192, âncora na base (96,180). São objetos estáticos por índice: cartucho, livros, cartas, baú fechado, baú aberto e bandeira.
- Portais do footer: conta, login, changelog, GitHub e privacidade, um por célula de 96 × 96. Selecione a célula correspondente ao link.
- Botão: estados normal, hover e pressionado, um por célula; a moldura separada usa 9-slice com inset 16.
- Flashcard: frente, virando, verso e brilho de acerto. Mantenha o texto HTML sobre a área livre.

Os PNGs não têm animação embutida. O catálogo é uma prévia de integração; o app controla movimentos, posições, colisões, interação e dados reais.

## Tela do console e efeitos

O corpo do console mantém o enquadramento V3. A tela possui retângulo opaco exato em x=320, y=180, largura=640, altura=360, cor #16283a, com chanfro escuro. Posicione o preview HTML nesse retângulo e sobreponha `screen-bezel-glow.png` na mesma área.

Os quatro flashes e o reflexo do vidro preservam alfa suave. A transparência já está embutida; comece com opacidade 1 no elemento e ajuste no aplicativo. Use flashes com baixa frequência e desative-os quando houver preferência por movimento reduzido. Os demais recortes usam alfa binário, inclusive as partículas dos sprites.

## Origem e validação

Artes criadas com a ferramenta integrada de geração de imagens e referências do projeto. Tratamento posterior: recorte, vizinho mais próximo, limpeza do alfa, normalização das folhas, ajuste exato da tela e composição das faixas compartilhadas. `PROMPTS-UTILIZADOS.json` registra os prompts finais. `VALIDACAO.json` registra dimensões, quadros preenchidos, alfa e comparação das emendas.
