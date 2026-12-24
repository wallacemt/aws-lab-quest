# AWS Quest V2 — Lote 01

Pacote complementar ao V1, com os PNGs gerados e tratados até o limite de geração da conta. **O V2 ainda não está completo.** A lista exata do que falta está em `PENDENTES.md` e `PENDENTES.json`.

## Instalação e continuidade

Copie a pasta `awlq-landing/public/art/v2/` para a pasta correspondente do projeto. Os nomes do V1 e o pacote de cursores continuam válidos; este ZIP contém somente a nova leva. A identidade foi referenciada diretamente por `mascot-idle.png`, `hero-near.png` e pelo modelo ampliado do Nimbo.

Abra `catalogo.html` para conferir as imagens localmente e passar o mouse sobre os sprites para animar. O catálogo funciona sem build e sem rede. Leia `manifesto.json` para dimensões, quantidade de frames, duração sugerida, loop, ancoragem e checksums. `_reference.png` é material de design, não uma imagem de interface.

## Nimbo e animação

Os sheets do Nimbo têm uma linha de frames de 128 × 128. A ancoragem do canvas fica em (64, 116); oscilações e saltos acontecem dentro desse espaço. Use o mesmo tamanho de elemento para trocar as animações. Vire para a esquerda usando `scaleX(-1)` no personagem, mantendo o balão de diálogo separado.

```css
.nimbo {
  width: 128px;
  height: 128px;
  image-rendering: pixelated;
  background: url("/art/v2/nimbo/idle-blink.png") 0 0 no-repeat;
  animation: nimbo-idle 900ms steps(6) infinite;
}
@keyframes nimbo-idle {
  to {
    background-position-x: -768px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .nimbo {
    animation: none;
  }
}
```

Para outros sheets, ajuste a largura do deslocamento para `frame_width × columns` e `steps(columns)`. Animações marcadas como não repetitivas no manifesto devem tocar uma vez; após `animationend`, volte ao idle ou à pose final. `look.png` é uma sequência de poses direcionais: escolha o índice do frame em vez de reproduzi-la como loop. As durações no manifesto são sugestões de integração, não marcações de tempo embutidas no PNG.

Os efeitos estão em `fx/`. `nimbo/hearts.png` contém somente corações. Os acessórios em `nimbo/acc/` são overlays estáticos ajustados ao primeiro frame do idle; para poses muito inclinadas, adapte a posição por estado. `lv1-none.png` é intencionalmente totalmente transparente. Não assuma os nomes oficiais dos níveis: eles devem vir do app.

## Hero e interface

`island-desk.png` deixa o Nimbo sobreponível na mesa, com o notebook voltado ao visitante. As telas, etiquetas e áreas de texto são vazias. Adicione títulos, XP e rótulos com HTML, mantendo-os acessíveis.

`press-start.png`: três frames de 192 × 64, na ordem idle, hover e pressed. `nav-cartridge-tab.png`: dois estados de 160 × 56. `level-badge.png`: seis emblemas de 64 × 64. O arquivo `xp-bar-sheet.png` contém três peças, com cópias separadas `xp-bar-frame.png`, `xp-bar-fill.png`, `xp-bar-cap.png`. O preenchimento da barra deve ser recortado por uma caixa HTML de largura variável.

As molduras marcadas `nine_slice` trazem uma sugestão inicial de corte; confira o resultado no tamanho do componente antes de usar `border-image`. O tail do diálogo deve ficar na região de canto inferior e não na faixa que se repete. Se necessário, use a imagem como plano de fundo com texto sobreposto para preservar a moldura inteira.

## Escopo e conferência

As imagens passaram por recorte, limpeza de alpha e escala nearest-neighbor, conforme o documento. Dimensões e frames foram conferidos, incluindo transparência binária e ausência de frames totalmente vazios; a exceção intencional é `lv1-none.png`. O tile vertical da trilha teve as bordas conferidas. O catálogo permite revisão visual antes da integração final na landing.

Este pacote entrega arte, manifesto e exemplos de uso. A máquina de estados, os gatilhos de scroll, o carregamento de badges reais e a lógica do app continuam sendo implementados no projeto. O documento original foi incluído para a continuação das gerações; `PROMPTS-UTILIZADOS.json` registra os prompts já executados.
