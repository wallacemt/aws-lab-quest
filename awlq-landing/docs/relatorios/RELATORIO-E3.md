# Fase E3 — ajustes visuais e UX

| Ponto              | Mudança                                                                                                                                                                                                                                                             | Evidência no Firefox                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Arena           | Palco de `100svh` com posição fixa durante parte da passagem pelo capítulo, barra de HP própria e instrução, feedback e CTA sobre o chão. Boss, Nimbo, minion e plataformas têm posicionamento independente do cenário. O foco de teclado destaca o sprite do boss. | `cap6` e `arena-hp3` a `arena-hp0`. O verificador mede a altura do palco, confirma a posição durante a rolagem e compara o tamanho do boss a cada golpe.                 |
| 2. Capítulos       | Uma viewport para a abertura de cada capítulo, com texto e personagens no fluxo do layout. Os capítulos 4 e 5 integram a demonstração na própria cena. Uma camada de trilha atravessa os mundos intermediários.                                                     | `cap2`, `cap4`, `cap5`, `cap6` e `cap8`. O verificador compara os retângulos das artes com os limites de cada cena e mede a continuidade dos seis mundos.                |
| 3. CTA final       | Pódio, Nimbo coroado, baú aberto, portal e confete no mundo 6. Os dois acessos ficam sob o título e o benefício. A média, a contagem e o total de questões dependem da API. A certificação selecionada aparece no pódio quando tem selo.                            | `cta`. A resposta de teste mostra 4,8/5, quatro avaliações e 12.345 questões. O cenário 404 verifica a ausência de prova social.                                         |
| 4. Rodapé          | O panorama noturno V2 tem espaço próprio para a arte inteira sobre o mundo 6. Nimbo dorme entre as ilhas. Os portais ficam em uma grade e a versão fornecida pela API aparece junto dos créditos.                                                                   | `footer`. As capturas com resposta de teste mostram `v2.3.4`.                                                                                                            |
| 5. Flashcard       | Uma única carta com duas faces, transição ao virar e anúncio da resposta para tecnologias assistivas. O clique e a tecla Enter viram a carta.                                                                                                                       | `cap4` mostra a pergunta e `flashcard` mostra a resposta. O teste aciona Enter e verifica o estado do botão.                                                             |
| 6. Console         | A tela usa x=320, y=180, 640 × 360 do manifesto, com textura V3, paleta roxa, ícone, descrição e link “Abrir”. Uma camada atrás do PNG preenche os pixels transparentes do aro.                                                                                     | `console` e `extra-feature-layout`. O teste mede a posição e o tamanho com tolerância de 1 px e aciona um cartucho.                                                      |
| 7. Hero e HUD      | A falha da API usa fallback silencioso e gera `console.warn` em desenvolvimento. A arte do céu preenche a largura e os ícones, rótulos e logo ganharam espaço no HUD.                                                                                               | `hero-404` nos quatro tamanhos. O verificador confere o texto visível, o aviso no console quando `DEV` está ativo e a ausência de prova social.                          |
| 8. Carregamento    | A arte existente cobre a viewport e o diálogo permanece centrado.                                                                                                                                                                                                   | `loading` nas quatro proporções, com decodificação da imagem aguardada antes da captura.                                                                                 |
| 9. Recortes        | Verificação geométrica de artes nos palcos, no hero, no carregamento, no console, no CTA, no rodapé e nas seções de dados. Os carrosséis têm recorte horizontal intencional e mantêm a validação no eixo vertical.                                                  | `scripts/verify-e3.ts` mede os elementos, a seção, a viewport, quando aplicável, e os ancestrais que limitam a área visível.                                             |
| 10. Scrollbar      | Cores roxo e creme na barra nativa e indicador pixel de progresso quando o sistema usa barras sobrepostas.                                                                                                                                                          | `rolagem`. O teste confere as cores computadas e a posição do indicador.                                                                                                 |
| 11. Voltar ao topo | Controle flutuante após uma viewport. A ação usa Lenis com movimento normal e rolagem instantânea com movimento reduzido. O foco vai para o hero.                                                                                                                   | `rolagem`. O teste aciona Enter e confere o foco e a posição final.                                                                                                      |
| 12. Idioma         | Preferência manual gravada, seguida pelos idiomas aceitos pelo navegador e pelo fuso reconhecido. Inglês cobre a ausência de correspondência. O atributo `lang` acompanha a seleção.                                                                                | Sete testes no arquivo `scripts/landing.test.ts`, incluindo os casos solicitados de idioma e fuso. O Firefox também verifica troca manual, recarga e controle traduzido. |

O critério para idioma usa apenas dados disponíveis no navegador. A implementação não precisa de cabeçalho de país. Os complementos de arte propostos estão em [E3-ARTES-FALTANTES.md](../../docs/E3-ARTES-FALTANTES.md).

## Capturas antes e depois

| Viewport    | Antes                                          | Depois                                          | Demais seções                                       |
| ----------- | ---------------------------------------------- | ----------------------------------------------- | --------------------------------------------------- |
| 1920 × 1080 | [Montagem](e3-capturas/firefox-1920-antes.jpg) | [Montagem](e3-capturas/firefox-1920-depois.jpg) | [Varredura](e3-capturas/firefox-1920-varredura.jpg) |
| 1280 × 900  | [Montagem](e3-capturas/firefox-1280-antes.jpg) | [Montagem](e3-capturas/firefox-1280-depois.jpg) | [Varredura](e3-capturas/firefox-1280-varredura.jpg) |
| 768 × 850   | [Montagem](e3-capturas/firefox-768-antes.jpg)  | [Montagem](e3-capturas/firefox-768-depois.jpg)  | [Varredura](e3-capturas/firefox-768-varredura.jpg)  |
| 375 × 812   | [Montagem](e3-capturas/firefox-375-antes.jpg)  | [Montagem](e3-capturas/firefox-375-depois.jpg)  | [Varredura](e3-capturas/firefox-375-varredura.jpg)  |

Os PNGs em resolução original ficaram em `/tmp/awlq-e3-before` e `/tmp/awlq-e3-after-final`. As capturas usam Firefox 155.0 headless. As imagens da linha de base vieram da compilação anterior às mudanças. As demais usam respostas simuladas 200 e 404 para `/api/public/landing`.

A bandeira V2 tem pixels de outra figura à esquerda do desenho principal. A máscara omite esse fragmento e preserva a bandeira. O carregamento preenche a altura em retrato com recorte lateral intencional. A Arena preserva as duas colunas com a composição da arte existente estendida verticalmente em retrato. No console, a grade fica abaixo do aparelho em telas de até 900 px e segue o fluxo da página.

### Reprodução

Na pasta `awlq-landing`, compile a landing e o verificador. Defina `PLAYWRIGHT_MODULE` para o `index.mjs` do playwright-core e `FIREFOX_BINARY` se o executável local não for o padrão.

```bash
bun run build
bun build scripts/verify-e3.ts --target=node --packages=external --outfile=/tmp/awlq-e3-verify.mjs
node /tmp/awlq-e3-verify.mjs
```

O verificador aceita `E3_WIDTH` para testar uma largura por execução, `E3_ASSERT_ONLY=1` para repetir as asserções sem gravar capturas, `E3_CAPTURES` para definir a pasta de destino, `E3_DIST` para escolher o diretório compilado e `E3_BEFORE=1` para reproduzir a linha de base com a compilação D3. Para conferir o 404 com `import.meta.env.DEV` ativo, gere uma compilação separada com `NODE_ENV=development bun run build --mode development --outDir /tmp/awlq-e3-dist-dev` e execute com `E3_DIST=/tmp/awlq-e3-dist-dev E3_DEV=1`.

## Verificação local

| Comando                            | Saída                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| `bun run build`                    | Vite 8.4.2 compilou 66 módulos. JavaScript inicial de 142,69 kB gzip segundo o Vite. |
| `bun run --bun tsc --noEmit`       | Código de saída 0, sem diagnósticos.                                                 |
| `bun test scripts/landing.test.ts` | `7 pass`, `0 fail`, `355 expect() calls`.                                            |
| `bun scripts/check-sprites.mjs`    | `169 PNGs V2 conferidos` e `58 PNGs V3 conferidos`.                                  |
| `bun run lint`                     | Código de saída 0, sem erros ou avisos.                                              |

A inspeção das capturas e a verificação geométrica passaram nas quatro larguras. O Firefox confirmou a Arena ocupando a viewport após o acesso pelo HUD, com HP 3 → 2 → 1 → 0 e foco por brilho no sprite.

O pacote inicial completo somou **193.635 bytes gzip** com compressão nível 6, incluindo HTML, JS, CSS, cursor e duas fontes. Imagens e módulos carregados depois da entrada ficam fora dessa medição.

As capturas de falha em desenvolvimento estão em `/tmp/awlq-e3-dev-final`. O sandbox bloqueou a abertura da porta local do Vite e a solicitação para executar fora do sandbox foi rejeitada. A compilação com `NODE_ENV=development` e respostas interceptadas permitiu observar o `console.warn` nas quatro larguras. Ficaram fora da validação o servidor de desenvolvimento com proxy, o Nginx, a API real, o fluxo externo de cadastro e navegadores diferentes do Firefox.
