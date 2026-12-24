# Fase F3 — integração das artes V4

| Tarefa                         | Mudança                                                                                                                                                                                                                                                                                                                         | Evidência                                                                                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arena                          | Palco V4 de 100 svh com variante portrait, fixação durante parte da rolagem, HUD, painel de instruções e CTA sobre o chão. A plataforma vem da própria cena, o primeiro plano passa diante dos pés e o boss diminui conforme o HP. Quatro flashes se alternam com intervalos de 7,9 s e são desativados com movimento reduzido. | Capturas `cap6` e `arena-hp{3,2,1,0}`. O verificador mede altura, fixação, redução do sprite, limites de enquadramento e ausência de contorno retangular no botão.                      |
| CTA                            | Cena responsiva com Nimbo coroado ancorado no pódio e confete em loop. Link de cadastro com moldura 9-slice de 16 px e células normal, hover e pressionada. Título, benefício, links e prova social em HTML.                                                                                                                    | Capturas `cap8`, `cta` e `emenda-cta-footer`. A API simulada com dados produz as duas linhas de prova social. Em HTTP 404 o bloco fica ausente.                                         |
| Footer                         | Cena noturna responsiva, Nimbo dormindo, estrelas, cinco links com a célula correspondente e versão fornecida pela API. A arte do footer se sobrepõe à faixa já presente no CTA.                                                                                                                                                | Capturas `footer` e `emenda-cta-footer`. As oito faixas de 96 px dos quatro encontros V3/V4 e V4/V4 foram comparadas pixel a pixel em desktop e portrait. As oito comparações passaram. |
| Loading                        | Seleção por proporção de viewport, com preload para a variante aplicável. A imagem principal preserva a proporção e um canvas reflete as bordas do céu com transição de cor nas áreas restantes. Nimbo voando por sprite.                                                                                                       | Capturas `loading` nas quatro dimensões principais e na proporção ultrawide.                                                                                                            |
| Console                        | Corpo V4 e HTML posicionado pelo retângulo do manifesto. Reflexo do vidro sobreposto com a transparência original.                                                                                                                                                                                                              | Capturas `console` e verificação geométrica de x=320, y=180, 640×360 no quadro de 1280×720. O verificador também ativa um cartucho por teclado e confere o destino da ação.             |
| Capítulos                      | Células de props alinhadas pela base e trilha V4 repetida na vertical. O cartão mostra a frente, a virada, o verso e o brilho, com texto HTML.                                                                                                                                                                                  | Capturas `cap2`, `cap4`, `cap5`, `cap6`, `cap8` e `flashcard-verso`. A primeira e a última linha do PNG da trilha coincidem pixel a pixel.                                              |
| Fallback e arquivos anteriores | O runtime consulta os manifestos V3 e V4 de forma independente. Ausência de V4 devolve as composições V3/V2. Removi do registro do runtime a entrada obsoleta do véu de loading V3. Mantive os PNGs anteriores, conforme a restrição de remoção da tarefa.                                                                      | Verificação no Firefox com resposta 404 para o manifesto V4. Os catálogos antigos continuam íntegros e validados.                                                                       |
| Carregamento e movimento       | A primeira dobra prioriza o céu do loading. As cenas abaixo aguardam visibilidade, os sprites reutilizam o observador e os estados do botão são requisitados perto do CTA. API pública indisponível deixa a interface utilizável.                                                                                               | Rede observada antes da rolagem, teste de HTTP 404 e cenário com movimento reduzido.                                                                                                    |

## Verificação

| Comando                            | Saída                                                                                                                                         |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run build`                    | Vite 8.4.2, 67 módulos compilados. JavaScript inicial de 143,95 kB gzip segundo o Vite.                                                       |
| `bun run --bun tsc --noEmit`       | Código de saída 0, sem diagnósticos.                                                                                                          |
| `bun test scripts/landing.test.ts` | `7 pass`, `0 fail`, `355 expect() calls`.                                                                                                     |
| `bun scripts/check-sprites.mjs`    | `169 PNGs V2 conferidos`, `58 PNGs V3 conferidos`, `27 PNGs V4 conferidos`. O V4 também confere transparência, quadros, inventário e SHA-256. |
| `bun run lint`                     | Código de saída 0, sem avisos ou erros.                                                                                                       |

O pacote inicial, medido com gzip nível 6, soma **196.364 bytes** com HTML, JavaScript, CSS, scripts e estilos de cursor e duas fontes. A medição exclui imagens e chunks carregados depois da entrada.

## Inspeção no Firefox

Foram gerados e inspecionados **65 PNGs** em `/tmp/awlq-f3-delivery/`. As montagens `1920-inspecao.jpg`, `1280-inspecao.jpg`, `768-inspecao.jpg` e `375-inspecao.jpg` reúnem as 16 capturas de cada viewport. A captura `2560-loading.png` cobre a variante ultrawide. A inspeção mostrou os personagens, props, portais e console inteiros, a emenda CTA ↔ footer sem linha de separação e o loading sem faixas vazias. As extensões do céu aparecem nas bordas quando a proporção da tela difere da arte.

Saída do verificador:

```text
Firefox 155.0
Firefox 1920 × 1080: cenas, API 404, carregamento sob demanda e HP 3 → 2 → 1 → 0 verificados.
Firefox 1280 × 900: cenas, API 404, carregamento sob demanda e HP 3 → 2 → 1 → 0 verificados.
Firefox 768 × 850: cenas, API 404, carregamento sob demanda e HP 3 → 2 → 1 → 0 verificados.
Firefox 375 × 812: cenas, API 404, carregamento sob demanda e HP 3 → 2 → 1 → 0 verificados.
Fallback sem manifesto V4, loading ultrawide e movimento reduzido verificados.
Verificação automática de cortes sem falhas.
```

Para reproduzir o navegador, execute a partir de `awlq-landing/` após o build. `PLAYWRIGHT_MODULE` aponta para o `index.mjs` do Playwright. `FIREFOX_BINARY` é opcional quando o Playwright já tem seu Firefox instalado.

```bash
bun build scripts/verify-f3.ts --target=node --packages=external --outfile=/tmp/awlq-f3-verify.mjs
node /tmp/awlq-f3-verify.mjs
```

O verificador intercepta a API e serve os arquivos do build pelo próprio navegador. A API real, o proxy Nginx, os destinos externos dos links e outros navegadores ficaram fora desta rodada.
