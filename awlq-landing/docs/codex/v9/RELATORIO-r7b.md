# Rodada 7b · Polimento do Ato 1

## Arquivos

| Ação                | Arquivos                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Criados             | `src/components/LangMenu.tsx`; `src/acts/shared/{AwsMark,CtaButton,QuestionsRibbon,ShopTooltip,TimeBridge}.tsx`; `src/acts/shared/actEase.ts`; este relatório |
| Alterados           | `src/{App.tsx,components/Nav.tsx,story/Journey.tsx}`; `src/acts/{Act1Street.tsx,acts.css,shared/CountUp.tsx,shared/tokens.css}`; `src/i18n/{pt-BR,en,es}.ts`  |
| Removidos no código | Seletor nativo, tooltips individuais, estilos do cartão móvel anterior, CTA primário duplicado e a antiga faixa `.act-bridge-art`                             |

## Decisões

- O seletor de idiomas usa um combobox somente de seleção. O botão mantém o foco e indica a opção em navegação com `aria-activedescendant`. A lista marca a escolha persistida com `aria-selected` e mostra os três nomes no próprio idioma. Tab, Escape e clique externo fecham a lista.
- A constante `NAV_LINKS` mantém as quatro posições. A presença dos IDs no DOM determina quais são links. O observer acompanha a montagem tardia das seções e ignora mudanças nas folhas de texto, inclusive os quadros do contador. Depoimentos fica disponível quando o Journey monta seu mural com dados. O indicador usa a posição e a largura do link ativo, aferidas pelo seu ref e atualizadas em redimensionamento.
- Hero e nav compartilham o CTA de cadastro. O brilho roda uma vez no hover ou após cinco segundos de visibilidade suficiente. Um observer suspende o efeito fora da viewport, e a preferência de movimento e a visibilidade da aba também interrompem o ciclo.
- O tooltip mede o alvo, o cartão e os elementos de primeiro plano de `.act-street-copy` na viewport. Tenta acima com 16 px de folga e respeita os 88 px reservados ao nav. Usa a posição inferior quando a superior não cabe ou cruza a copy. Quando as duas posições falham, tenta a faixa livre mais próxima. Em uma janela baixa demais para acomodar o cartão sem colisão, oculta a prévia e o link da loja segue acessível. A borda horizontal para em 12 px e a seta usa o centro do hotspot como referência. O mesmo painel fica fixo na base no mobile, incluindo para as lojas da fileira rolável. Abrir recebe foco ao tocar, e fechar devolve o foco ao alvo.
- A marca AWS entra com o título, preserva a cor original do asset e informa “AWS” no texto alternativo. O grupo da marca e das palavras imediatamente seguintes permanece unido. O contador começa junto do subtítulo, após cerca de 1 s, e usa o easing cúbico do `CountUp` por 1,6 s. Quando a API chega depois da entrada, o contador começa na chegada. A fita reserva a largura do valor formatado e o subtítulo reserva altura para a frase sem dados. Em movimento reduzido, a fita mostra o número final e o brilho fica desligado.
- A cor modal da última linha da arte, amostrada em RGB com PIL, é `#feebe2` no desktop (150 de 3.840 pixels) e `#e7abe6` no mobile (32 de 1.440 pixels). Um degradê da rua termina nessa cor. A fileira móvel herda a mesma cor no rodapé. O `TimeBridge` recebe essa saída via `--street-exit` e o Journey efetivamente pinta o fundo do primeiro `World` com `--bridge-1: #201132`, cor base já usada pela landing. A máscara do cenário legado parte de transparente sobre esse token. O gradiente de oito paradas fica totalmente opaco na cor de saída na coordenada exata do fim da rua e na cor de entrada na coordenada exata do início do Journey. As sobreposições negativas e essas duas paradas usam as mesmas variáveis CSS.
- A faixa usa a arte `blend-dawn-day.webp`, duas nuvens em direções opostas e dez partículas. O progresso do ScrollTrigger alimenta tweens `quickTo` reaproveitados para deslocamento e crossfade. A rua perde opacidade e sobe na saída. O primeiro conteúdo do Journey sobe 24 px e ganha opacidade ao entrar nos 20% inferiores da viewport. Movimento reduzido conserva as dimensões, com névoa estática e sem partículas.

## Contrastes medidos

A medição usou a luminância relativa sRGB e a fórmula `(Lclaro + 0,05) / (Lescuro + 0,05)`. Os painéis escuros foram compostos sobre branco e os claros sobre preto. Os fundos com hover incluem a camada do controle. Cores exibidas arredondadas para RGB de 8 bits. As razões foram calculadas antes do arredondamento.

| Uso                                             | Frente    | Fundo                    |   Razão |
| ----------------------------------------------- | --------- | ------------------------ | ------: |
| Tooltip, título                                 | `#fff6e6` | `#2d1d4d`, topo do vidro | 14,00:1 |
| Tooltip, descrição a 88%                        | `#e6dcd4` | `#2d1d4d`                | 11,11:1 |
| Tooltip, link Abrir                             | `#ff9900` | `#2d1d4d`                |  7,01:1 |
| CTA, extremo inferior da face                   | `#1d1233` | `#ff9900`                |  8,27:1 |
| CTA, extremo superior da face                   | `#1d1233` | `#ff9f0f`                |  8,62:1 |
| CTA, anel externo sobre interno                 | `#ff9900` | `#120a2a`                |  8,90:1 |
| Fita                                            | `#1d1233` | `#ff9900`                |  8,27:1 |
| Nav escuro, rótulos                             | `#fff6e6` | `#3d3650`                | 10,62:1 |
| Botão de idioma escuro em hover                 | `#fff6e6` | `#5c5568`                |  6,64:1 |
| Nav claro, rótulos                              | `#1d1233` | `#e0d8ca`                | 12,57:1 |
| Botão de idioma claro em hover                  | `#1d1233` | `#c9c1b8`                |  9,92:1 |
| Popover, nome da opção pressionada              | `#fff6e6` | `#484056`                |  9,11:1 |
| Popover, indicador da opção selecionada em foco | `#ff9900` | `#3b334c`                |  5,55:1 |
| Nav escuro, rótulo desabilitado a 45%           | `#948c94` | `#3d3650`                |  3,51:1 |
| Nav claro, rótulo desabilitado a 45%            | `#887f86` | `#e0d8ca`                |  2,74:1 |
| Letras da marca AWS na faixa de 96% do scrim    | `#232f3e` | `#f5ecdd`                | 11,59:1 |

## O que o dono deve conferir no navegador

- **390×844** · Wordmark, código do idioma e CTA curto no mesmo eixo. Conferir a linha de base da marca, a quebra do título, a fita, os dois CTAs e o espaço até Nimbo. Abrir o cartão de uma fachada e de uma loja da fileira. Fechar pelo botão e por Escape e verificar o retorno de foco.
- **768×1024** · Quatro destinos centrais e CTA completo nos três idiomas. Conferir o título com marca, as lojas nas pontas e a distância do tooltip ao topo do nav e à copy quando ele troca de lado.
- **1440×900** · Entrar com teclado nas lojas, mover o mouse entre elas e até o link Abrir. Conferir o movimento do indicador ao chegar a Depoimentos, o brilho do CTA e o brilho único ao terminar a contagem.
- **1920×1080** · Conferir a marca na escala máxima da serif e a posição de Nimbo. Rolar nos dois sentidos e observar a rua, o crossfade das nuvens e a entrada do Journey.
- **Nas quatro resoluções** · Conferir a emenda a 100% de zoom em captura estática, a ausência de uma faixa sólida de mais de 120 px e a geometria da névoa com movimento reduzido. Verificar ausência de rolagem horizontal e de saltos ao carregar a fonte, a marca e os dados. Testar PT, EN, ES, persistência após recarregar, navegação completa do seletor e o subtítulo sem fita quando a API falhar.

## Validação e pendências

- `bun run lint` · `eslint src vite.config.ts scripts/*.mjs eslint.config.mjs --max-warnings=0` executado com código de saída 0, sem avisos.
- `bun run build` · código de saída 0. O Vite 8.4.2 registrou `✓ 79 modules transformed.` e `✓ built in 21.21s`.
- `bun test scripts/landing.test.ts` · 7 passaram, 0 falharam, 529 chamadas a `expect`.
- `git diff --check -- src docs/codex/v9` passou. A busca em `src/` por `act-bridge-art`, `act-street-tooltip`, `act-primary`, `act-shop-card` e a classe antiga da ponte não retornou ocorrências.
- O servidor local recebeu `listen EPERM`. O Chromium e o headless shell falharam ao iniciar dentro do isolamento com `Operation not permitted`. A solicitação automática para executar a verificação local fora do isolamento foi rejeitada com `approval request failed`. As capturas, as interações e a medição de CLS nas quatro resoluções ficaram pendentes.
