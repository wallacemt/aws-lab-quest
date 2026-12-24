# Fase B3 — revisão da landing

## Tratamento de imagem e proporção

| Arte ou contexto                                    | Problema identificado                                                                                               | Alteração                                                                                                                                                                                                                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Camadas V1 e ilha do hero                           | Camadas usavam preenchimento com corte. O mascote fixo dividia espaço com a caixa de diálogo.                       | Camadas inteiras com dimensões intrínsecas, máscara nas bordas e medição do ponto da ilha. Nimbo do hero com célula de 256 px, partindo de 128 px.                                                                                         |
| Loading V2                                          | Imagem de fundo cobria todo o viewport com corte. A parede de nuvens era esticada.                                  | Imagem com `contain`, gradiente nas sobras e sobreposição da entrada. O véu com alfa usa o V3 quando anunciado.                                                                                                                            |
| Mundos, arena e rodapé                              | Imagem recortada para preencher cada seção, faixas coloridas e divisores separando as cenas.                        | Arte com `contain`, gradientes e máscaras em sobreposição. Textos longos ficam sobre painéis.                                                                                                                                              |
| Folhas de sprites e botões                          | O recorte por porcentagem e `steps()` podia interpolar a transição. O botão Start tinha três recortes CSS próprios. | Um componente usa posições integrais em pixels, proporção do manifesto V2, escala inteira de ampliação e reduções discretas nos espaços menores. A folha anterior permanece até a nova estar decodificada e atingir uma fronteira de loop. |
| Acessórios do Nimbo, olhos do boss e fala do mentor | Posições baseadas em um quadro de referência.                                                                       | Medição do canal alfa em 229 quadros e 42 estados. Os acessórios seguem a cabeça, os olhos e efeitos seguem o corpo na Arena e o balão acompanha a coruja.                                                                                 |
| Estante, mesa, adereços, baús e pódio               | Caixas quadradas ou dimensões declaradas manualmente podiam divergir do PNG.                                        | `Art` usa as dimensões do manifesto V2. Núcleos ilustrativos e adereços mantêm a proporção.                                                                                                                                                |
| Selos de certificação                               | A URL remota pode falhar e os selos podem ter proporções diferentes.                                                | Selo com `contain`, sem envio de referenciador. O placeholder mostra o código do exame.                                                                                                                                                    |
| Console, slots e ícones                             | Console ocupava menos da metade da largura útil e a tela tinha pouco espaço para descrição.                         | Coluna de cerca de 62% da largura útil no desktop, prévia com link, grade com teclas de direção e arte separada por papel.                                                                                                                 |
| Molduras do HUD, cartões, plaquetas e barras        | Reaproveitamento de molduras pesadas e fundos CSS esticados para decorar.                                           | Placa cream, estados focáveis, 9-slice para as artes V3 anunciadas e componentes CSS para XP e HP no fallback.                                                                                                                             |
| Tipografia pixel                                    | Rótulos dependiam de conversão para maiúsculas no CSS.                                                              | Rótulos de destaque acentuados já são escritos em maiúsculas. A tabela `cmap` local contém Í, Ç, Õ, Ã, É, Ú, Á, Ó, Ñ, Ê, Ô e Ü.                                                                                                            |

## Integração

O nginx e o Compose apontam o proxy da mesma origem para o serviço do app na rede Docker. A rota é pública e encaminha os dados por JSON. O `next.config` do app aceita imagens de `*.supabase.co`. Os selos da landing são elementos `img` comuns e a configuração de imagens do Next não é aplicada a eles. A VPS e a stack de produção não foram alteradas.

O registro `src/art.tsx` já identifica os caminhos de HUD, mundos, console, Arena, depoimentos, seletor e véu de entrada. Os PNGs V3 ainda não estão no repositório. O fallback foi exercitado nos testes de normalização do manifesto. As dimensões e âncoras reais dessas artes serão verificáveis após a entrega.

O catálogo traduz os 18 recursos e os 14 códigos atuais de conquistas. Títulos oficiais das certificações, avaliações e entradas de changelog conservam o idioma de origem.

## Pontos da revisão

| Nº  | Implementação                                                                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Entrada com GSAP, sobreposição da abertura e do hero, pré-decodificação e integração com View Transitions quando disponível. Movimento reduzido usa um fade de 180 ms. |
| 2   | Lenis com `lerp: 0.082`, `wheelMultiplier: 0.88`, touch nativo e ticker GSAP. Parallax com `scrub: 0.8`. O HUD escreve o progresso com `quickSetter`.                  |
| 3   | Placa de HUD cream de 2 px, logo, um ícone por item, estado ativo pelo ScrollTrigger e menu recolhível com Escape e retorno de foco.                                   |
| 4   | Barra ligada à extensão rolável, oito marcos clicáveis, nomes reais dos níveis quando disponíveis e evento de comemoração com retorno ao estado normal ao subir.       |
| 5   | Sprite compartilhado, relógio acumulado por frame, pré-decodificação e verificador de dimensões reais. Os 169 PNGs V2 correspondem às dimensões esperadas.             |
| 6   | Tabela de âncoras gerada por alfa. Os PNGs de acessório mantêm a mesma escala da célula.                                                                               |
| 7   | Fundo contínuo, máscaras entre cenas, painéis legíveis e transição para o rodapé noturno.                                                                              |
| 8   | Console maior, prévia com link, grupos em grade e encaixe de cartucho. O payload completo contém 18 itens.                                                             |
| 9   | Ajustes de proporção detalhados na tabela anterior. A fonte embutida passou na inspeção de maiúsculas acentuadas.                                                      |
| 10  | Arena com três níveis de HP, redução em passos, fase 2, ataque, projétil, combo, dano, partículas, loot e reinício.                                                    |
| 11  | Seção de sequência e referências de apresentação removidas. Quiz diário e desafio semanal permanecem no catálogo do app.                                               |
| 12  | Alvo configurável no Vite, aviso de fallback em desenvolvimento, proxy nginx revisado, selos remotos com placeholder e teste do contrato.                              |
| 13  | Depoimentos reais em duas faixas, estrelas, datas locais, destaque, CTA externo e baú no estado vazio.                                                                 |
| 14  | PT-BR, EN e ES com persistência, metadados, formatação de números e datas e testes das chaves e dos parâmetros.                                                        |
| 15  | Nimbo da ilha em 2×.                                                                                                                                                   |
| 16  | Cursor e modo reduzido preservados. O build divide os módulos de seções em chunks. O tamanho inicial foi medido.                                                       |

## Arquivos

- Entrada e configuração — `src/App.tsx`, `src/main.tsx`, `src/intro.ts`, `src/smooth-scroll.ts`, `vite.config.ts`, `nginx.conf` e `.env.example`.
- Arte e HUD — `src/art.tsx`, `src/art-dimensions.ts`, `src/components/{art,Sprite,LoadingScreen,Nav,StartLink}.tsx`, `src/story/{anchors,chapters}.ts` e `src/story/{Chapter,Companion,Journey,NimboSprite}.tsx`.
- Conteúdo — `src/sections/{Activities,Arena,Collections,Features,FinalCta,Footer,Hero,ReviewsMarquee,Stats}.tsx` e `src/styles.css`.
- Dados e idioma — `src/services/landing-api.ts`, `src/data/fallback.ts` e `src/i18n/`.
- Verificações — `scripts/{png,check-sprites,measure-anchors}.mjs`, `scripts/{landing-fixture,landing.test,verify-browser}.ts`, `scripts/sprite-preview.tsx` e `scripts/check-frame-captures.py`. Instruções no `README.md` da landing.

## Resultados executados

- `bun run build` passou. O Vite reportou **141,21 kB gzip** para o JavaScript inicial e **9,69 kB gzip** para o CSS. Em gzip nível 6, o JavaScript inicial e o cursor somaram **142.007 bytes**.
- `grep -rl -- 'rt-awslq' dist` devolveu saída vazia.
- `bun scripts/check-sprites.mjs` conferiu **169 PNGs V2**. `bun scripts/measure-anchors.mjs` mediu **42 estados em 229 quadros**.
- `bun test scripts/landing.test.ts` passou com **5 testes e 340 verificações**. Foram cobertos o contrato completo, dados ausentes, o estado de avaliações vazio, o catálogo traduzido e o manifesto V3 ausente.
- A inspeção de `cmap` com fontTools confirmou doze maiúsculas acentuadas. Cada uma é mapeada para um glifo diferente do asterisco e da respectiva minúscula.
- Firefox verificou 1280, 768, 375 e 320 px sem rolagem horizontal no documento. As capturas em 1280, 768 e 375 px confirmaram XP em 100%, o troféu e o título do nível. Em 375 px o teste também confirmou a saída do estado de conclusão ao subir.
- A matriz tem 4 estados por 6 níveis em `/tmp/awlq-b3-nimbo-ancoras-4x6.png`. A sequência 2× em `/tmp/awlq-b3-nimbo-ampliado-{0,1,2}.png` passou na comparação com os três quadros originais. Os SHA-256 das silhuetas observadas e esperadas coincidiram em todos os casos.
- O Firefox foi testado com uma cópia local da compilação e os dados do mock injetados no navegador. Os estados de avaliações preenchido e vazio foram exercitados com essa configuração. O índice dos PNGs está em `/tmp/awlq-b3-capturas.txt`.
- O sandbox recusou a abertura das portas do servidor mock e do Vite com `EPERM`. A solicitação de execução fora dele falhou na camada de permissões. O HTTP 200 do app real e a integração de rede via nginx e Compose ficam pendentes de um ambiente com o app em execução.
- O Firefox não expôs a entrada `longtask` no `PerformanceObserver`. O Chromium encerrou ao iniciar com `Operation not permitted`. O limite de 50 ms por tarefa durante o scroll ficou sem medição.

- Nas três larguras com captura, a Arena passou de 3 para 2, 1 e 0 HP e voltou a 3. O seletor alterou o idioma do documento para EN e ES. A sequência de entrada, o HUD, as transições dos capítulos, o console, os depoimentos e o seletor estão no índice de capturas.
- O console do Firefox retornou `[]` em erros tanto com o payload mockado quanto com o fallback da compilação de produção. O fallback renderizou 18 recursos e não exibiu a faixa de desenvolvimento. A faixa em execução via proxy do Vite permanece sem teste visual por causa do bloqueio das portas locais.
