# Rodada 7 · Fundação V9, navegação e Ato 1

A rua de Cloud Town abre a landing. Cada loja leva a uma função do app pelo `appLink`. O subtítulo mostra a quantidade de questões da API quando disponível e usa uma frase sem número durante o carregamento e em caso de falha. A loja de Novidades inclui a versão quando a API a fornece.

O Journey anterior começa depois da faixa `blend-dawn-day`. A faixa termina em `--night` e os primeiros 48 px do Journey dissolvem essa cor sobre o cenário legado. O Nav mantém o seletor PT, EN e ES. A âncora Depoimentos aparece quando o Journey renderiza a seção correspondente. O app e Progressão ficam ocultos enquanto seus destinos ainda não existem.

No mobile, o primeiro toque na loja abre um cartão com descrição e o link Abrir. O foco vai para esse link e volta à loja ao fechar o cartão pelo botão ou por Esc. Arena, Biblioteca e Ranking ficam na cena. Simulados, Mentor IA, Flashcards e Novidades ficam na fileira rolável. O Ranking móvel foi ajustado para x = 85% para acompanhar a fachada da arte.

A ampliação desktop mira 58% da altura visível e é limitada a 108% da largura da tela. Em 768×1024, a arte fica com cerca de 829×353 px. Cobrir 58% da altura nesse tablet exigiria aproximadamente 1.397 px de largura e esconderia as lojas das pontas. Os alvos acompanham as coordenadas da própria arte.

## Arquivos

| Ação      | Arquivos                                                                                                                                           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Criados   | `src/acts/Act1Street.tsx`, `src/acts/acts.css`, `src/acts/shared/{tokens.css,Sprite.tsx,Hotspot.tsx,useActProgress.ts,WordReveal.tsx,CountUp.tsx}` |
| Alterados | `index.html`, `src/{App.tsx,main.tsx,intro.ts,styles.css}`, `src/components/Nav.tsx`, `src/i18n/{pt-BR,en,es}.ts`                                  |
| Removidos | `src/sections/Hero.tsx`, `src/story/Companion.tsx`, estilos do Hero, do Companion e da navegação anterior                                          |

`useActProgress(ref, onProgress)` emite progresso normalizado por ScrollTrigger. `WordReveal` e `CountUp` preenchem o `progressRef` recebido com um callback que atualiza o DOM. Um consumidor futuro pode repassar o valor do hook com `(progress) => progressRef.current?.(progress)`. Com movimento reduzido, a revelação e o contador mostram o estado final.

## Amostras das artes

A primeira e a última linha foram lidas em RGB com PIL. Os tokens usam o pixel mais frequente de cada borda, que tem pequenas variações de compressão e da própria arte.

| Token                     | Borda                                       | Cor modal |    Ocorrências |
| ------------------------- | ------------------------------------------- | --------- | -------------: |
| `--scene-hero-top`        | Primeira linha de `hero-street.webp`        | `#ccaafc` |   980 de 3.840 |
| `--scene-hero-mobile-top` | Primeira linha de `hero-street-mobile.webp` | `#bf9ff5` |   880 de 1.440 |
| `--scene-bridge-top`      | Primeira linha de `blend-dawn-day.webp`     | `#fed1be` | 2.486 de 3.840 |
| `--scene-bridge-bottom`   | Última linha de `blend-dawn-day.webp`       | `#88d1fd` | 1.923 de 3.840 |

Na primeira linha desktop, esquerda, centro e direita deram `#caa8fc`, `#cba9fb` e `#c9aafb`. No mobile, deram `#be9ef4`, `#bf9ff5` e `#be9ef4`. A borda inferior da rua varia com a ilustração. O gradiente dissolve essa borda na cor de entrada da ponte.

## Contrastes medidos

O cálculo linearizou os canais sRGB, aplicou os pesos de luminância relativa 0,2126, 0,7152 e 0,0722 e dividiu `(Lclaro + 0,05)` por `(Lescuro + 0,05)`. A tabela usa cores compostas com o pior fundo teórico para os painéis e para as alfas indicadas do scrim. Esses valores caracterizam as combinações de CSS e as amostras do arquivo, sem leitura de pixels em uma captura do navegador.

| Uso                                                    | Texto ou sinal | Fundo de cálculo                    |       Contraste |
| ------------------------------------------------------ | -------------- | ----------------------------------- | --------------: |
| Título e rótulo na faixa de 96% do scrim               | `#1d1233`      | `#f5ecdd`, papel a 96% sobre preto  |         15,11:1 |
| Itálico do título                                      | `#b34a00`      | `#f5ecdd`, papel a 96% sobre preto  |          4,60:1 |
| Corpo, link secundário e dica na faixa de 72% do scrim | `#1d1233`      | `#b8b1a6`, papel a 72% sobre preto  |          8,32:1 |
| Itálico sobre as duas amostras de céu sem scrim        | `#b34a00`      | `#ccaafc` e `#bf9ff5`               | 2,75:1 e 2,44:1 |
| CTA primário                                           | `#1d1233`      | `#ff9900`                           |          8,27:1 |
| Rótulos do Nav escuro                                  | `#fff6e6`      | `#6c677b`, noite a 62% sobre branco |          5,07:1 |
| Rótulos do Nav claro                                   | `#1d1233`      | `#c7c0b3`, papel a 78% sobre preto  |          9,79:1 |
| Tooltip e cartão móvel                                 | `#fff6e6`      | `#251e3b`, noite a 92% sobre branco |         14,75:1 |
| Chips e opções de idioma                               | `#fff6e6`      | `#120a2a`                           |         17,76:1 |
| Fechar cartão                                          | `#fff6e6`      | `#241446`                           |         15,49:1 |
| Foco laranja sobre o halo escuro                       | `#ff9900`      | `#120a2a`                           |          8,90:1 |

## O que o dono deve conferir no navegador

- **390×844** · Arte vertical, texto no céu, três alvos sobre Arena, Biblioteca e Ranking. Abrir e fechar o cartão, conferir o foco em Abrir, testar a fileira das outras quatro funções e verificar que só ela rola horizontalmente.
- **768×1024** · Sete lojas visíveis, em especial Arena e Novidades nas pontas. Conferir a altura do céu resultante do limite de ampliação, a dica e a continuidade até o Journey.
- **1440×900** · Sequência depois que o loader sai, título e CTAs livres, Nimbo andando pela calçada, alinhamento dos sete alvos, tooltip contido nas bordas, foco pelo teclado e fechamento com Esc.
- **1920×1080** · Encontro entre céu e imagem, diferença de parallax entre as nuvens, texto subindo nos primeiros 40% da rua e saída pelo gradiente escuro da faixa.
- **Nos quatro tamanhos** · Verificar ausência de rolagem horizontal da página, movimento reduzido, métrica real e fallback, o seletor de idioma e a linha de progresso. No desktop, conferir também a âncora Depoimentos quando a seção estiver disponível.

## Validação e pendências

- `bun run lint` · código de saída 0, sem avisos. Saída do script: `eslint src vite.config.ts scripts/*.mjs eslint.config.mjs --max-warnings=0`.
- `bun run build` · saída real `✓ 71 modules transformed.` e `✓ built in 20m 29s`. O build final do código com o ajuste do parallax também passou com `bun run build --outDir /tmp/awlq-r7-build`, que retornou `✓ built in 15m 5s`.
- Duas execuções sobrepostas do build no mesmo `dist/` falharam com `ENOENT` na cópia de assets. As execuções acima concluíram com diretórios de saída independentes.
- `grep -rn` não encontrou referências às classes e imports removidos em `src/`. `git diff --check -- index.html src` passou na landing.
- `bun test scripts/landing.test.ts` · 7 testes passaram, 0 falharam, com 521 chamadas a `expect`.
- O Chrome instalado falhou na inicialização headless com `setsockopt: Operation not permitted`. As quatro resoluções ainda precisam de inspeção visual e dos testes de interação no navegador.
- Os próximos atos e suas âncoras entram nas rodadas seguintes.
