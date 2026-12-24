# AWS Quest V2 — Lote 02

83 PNGs novos, complementares ao lote 01. Os dois lotes juntos entregam os nomes previstos no documento V2: 168 imagens de produção e uma referência visual. Este ZIP contém somente os 83 arquivos novos.

## Instalação

Copie `awlq-landing/public/art/v2/` para o mesmo caminho do projeto, junto aos arquivos do lote 01. Os assets V1 e o pack de cursores continuam em seus pacotes anteriores.

Abra `catalogo.html` para visualizar este lote localmente. Passe o mouse sobre uma folha de animação para reproduzir os quadros. O catálogo respeita a preferência de movimento reduzido. Seus controles permitem pausar a animação e escolher manualmente um frame e uma linha, inclusive as três intensidades da chama.

`manifesto.json` descreve os 83 arquivos deste ZIP: dimensões, frames, colunas, linhas, duração sugerida, loop e SHA-256. `manifesto-v2-completo.json` reúne os dois lotes e identifica a origem de cada arquivo; as imagens do lote 01 precisam ser obtidas no ZIP anterior. `PENDENTES.json` registra que não restam nomes de arquivos da lista de geração.

## Integração

- Use `image-rendering: pixelated` e escalas inteiras quando possível.
- Os PNGs não contêm animação embutida. Use sprite sheets com `steps(columns)` ou selecione um quadro pelo índice. A largura de cada quadro está em `frame_width`; a altura, em `frame_height`.
- A posição de um frame é `background-position: -(indice * frame_width)px -(linha * frame_height)px`. Cada linha funciona como uma sequência independente.
- Para reproduzir, desloque X de zero até `-(columns * frame_width)px` em `steps(columns)`. As durações do manifesto são sugestões; ajuste o ritmo no app.
- A chama de streak possui 3 linhas × 6 quadros de 96 × 96. Escolha a intensidade pela linha: pequena, média, grande.
- Os olhos do chefe são cinco poses isoladas: esquerda, direita, cima, baixo e centro. Escolha um frame conforme o cursor. O canvas de 192 × 192 mantém a escala de composição; refine o deslocamento sobre o idle na interface. Não reproduza essas poses como loop.
- As imagens `ranking/rival-*.png` são retratos individuais; `ranking/rivals.png` é a versão combinada. `loading/tips.png` reúne quatro ícones estáticos para alternância de dicas.
- Os painéis `card-frame-a`, `card-frame-b` e `bubble-9slice` têm 96 × 96; use inicialmente inset de 12 px para 9-slice e ajuste a cauda do balão conforme o layout. Mantenha textos em HTML.
- `certs/frame-gold.png` e `frame-locked.png` recebem o badge real da certificação no centro; os emblemas genéricos de conquistas não substituem os badges oficiais.
- Preenchimentos de barras e divisores têm bordas horizontais compatíveis para repetição. A largura do preenchimento deve representar o progresso real do app.
- As camadas de nuvens têm topo sólido e borda inferior recortada. Na transição de loading, anime as camadas em velocidades diferentes; use um fade curto quando houver preferência por movimento reduzido.

## Tratamento dos arquivos

Geração de imagens a partir dos prompts e referências do projeto, seguida de recorte, ajuste por vizinho mais próximo, redução de paleta e limpeza do canal alfa. Ícones recebidos como variações foram recortados para uma única versão nos arquivos estáticos. Os fundos de capítulos e loading são opacos. As animações são desenhos gerados quadro a quadro: a prévia serve para avaliar seu movimento e ajustar tempos no aplicativo.
