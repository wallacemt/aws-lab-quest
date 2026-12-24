# Sprint da landing — checklist (prazo: amanhã 12h00)

Legenda: `[x]` feito e confirmado por você · `[~]` implementado, falta conferir · `[ ]` pendente · `[A]` depende de arte nova (você gera, ver docs).
Nada foi commitado.

## Confirmados por você

- [x] Linha do topo do loading removida
- [x] Scrollbar nativa oculta

## BLOCO 1 — Código (Codex)

- [~] 1. Loader único no React; painel V2 decorativo removido. Confirmar visualmente se a transição não exibe snapshot duplicado.
- [~] 2. Follow segue com Companion/ScrollTrigger; sprites usam metadados V4 se a folha estiver no manifesto e V2 como fallback. O manifesto V4 atual não contém spritesheets de Nimbo.
- [~] 3. Tela do console usa o aspect ratio e área do `screen_rect`; conferir enquadramento visual.
- [~] 4. Minibosses removidos; HP/dano por acerto mantidos; duração da animação especial ampliada para evitar corte. Conferir coreografia visual.
- [~] 5. Mural acima da lista e até 8 conquistas priorizadas por raridade; altura reduzida. Conferir composição visual.
- [~] 6. Cartões redesenhados com avatar redondo, handle truncado e superfície opaca; conferir responsividade visual.
- [~] 7. Trilha duplicada só quando há cartões suficientes, movimento pausável e estados vazios com CTA; conferir fluidez no navegador.
- [~] 8. Balão reposicionado e menor; copy opaca sem borda superior; release permanece clicável e exibe lista curta. Conferir sobreposição no footer.
- [~] 9. CTA em pt-BR com benefício concreto, microcopy, botões com estados de interação e Entrar; conferir contraste no fundo V4.
- [~] 10. Superfícies relevantes agora usam creme/lilás opacos com borda e sombra; não há ocorrências `rgba(0, 0, 0` em `styles.css`.
- [~] 11. Cartuchos e textos de console impedem quebra dentro das palavras; conferir rótulos longos em telas estreitas.
- [~] 12. Camadas do capítulo 2 e do card ajustadas em relação ao header; conferir a saída do sticky visualmente.

## BLOCO 2 — Transições e artes (você gera, Codex aplica)

- [~] 13. Transições V5 aplicadas; falta conferência visual no navegador.
- [~] 14. Nuvens e cenas V5 aplicadas com limite de dimensão nativa; falta conferência visual no navegador.
- [~] 15. Conquistas V5 transparentes aplicadas com ponte temporária para a API; falta conferência visual no navegador.
- [~] 16. Artes de `public/art/v5/` aplicadas e registradas no manifesto V5. WebP ficou pendente: não há script de conversão na landing; PNG continua como fallback.
- [ ] 17. Migrar imagens das conquistas em PRODUÇÃO (só com sua confirmação explícita e o MCP admin autenticado; hoje 401)

## BLOCO 3 — Validação (eu, no navegador)

- [ ] 18. Subir app local (bloqueado: `/mnt/e` travado, precisa `wsl --shutdown`)
- [ ] 19. Validar com dados mock: certificações, XP, conquistas, biblioteca, releases, depoimentos
- [ ] 20. Performance: Lighthouse + throttling (Slow 3G/Fast 4G), skeleton de imagens
- [ ] 21. Bug do scroll ao alternar janela (Windows)
- [ ] 22. Responsivo 375px e telas grandes; pt-BR/en/es

## Pendências gerais

- [ ] Revisar a remoção de `awlq-app/.impeccable/config.json` feita pelo Codex
- [ ] Remover `dist/` gerado pelo build
- [ ] Commit pelo usuário

## VERIFICAÇÃO 1 (Playwright 1440x900, dados reais do dump) — defeitos encontrados

Sem erros no console; página de 15.180 px; API real respondendo.

- [~] V1. Hero: arte do mundo removida; imagem do céu cobre a dobra inteira e recebe fade inferior para integrar a ilha
- [~] V2. Mundos V5: máscara radial mais ampla suaviza as bordas opacas sem caixas visíveis
- [~] V3. Arena: fade lilás no topo integra a cena da arena em pelo menos 160 px
- [~] V4. Arena: só o boss, sem minibosses (visto, HP 3/3)
- [~] V5. Conquistas: mural limitado às 8 melhores; V5 só é usado para códigos com arquivo e demais usam `imageUrl` da API com recorte circular
- [~] V6. Biblioteca: os 8 itens reais exibem título, tipo, autor e categoria com link para a biblioteca
- [~] V7. Depoimentos vazios: baú menor em fluxo acima do texto e da ação
- [~] V8. Release: até 3 entradas quando disponíveis; sem entradas, tag + data + link para as notas no GitHub
- [~] V9. Footer: logo ao lado da copy; release centralizado em linha própria; cena noturna cobre o palco
- [~] V10. Footer: balão de até 200 px acima do Nimbo; Nimbo abaixo dos portais; clique acorda e o timer existente o faz dormir
- [~] V11. Console: removido o fundo lilás vazio do cartucho ao lado do ícone
- [x] V12. Rótulo "Knowledge Check" não quebra mais
- [x] V13. Cartões de certificação com moldura dourada, código e nome legíveis (visto)
- [ ] V14. Nimbo (follow) e sprites animados: verificar em vídeo/sequência; só vi o personagem em posições diferentes (parece seguir), animação não confirmada
- [ ] V15. Depoimentos com avaliação real e marquee: sem avaliação no banco; criar uma de teste no banco local para testar o cartão preenchido

## VERIFICAÇÃO 2 (servidor dev reiniciado com polling; antes servia código antigo)

NOTA: no WSL com projeto em `/mnt/e`, o Vite NÃO detecta mudanças de arquivo. Suba com `CHOKIDAR_USEPOLLING=1 bun run dev` ou reinicie o servidor a cada rodada, senão as capturas mostram código velho.

- [x] W1. Hero: céu cobre a dobra inteira, sem caixa retangular, sol e pássaros visíveis
- [x] W2. Release notes: cards com tag, data e "View release notes on GitHub ↗" (produção não tem `ChangelogEntry`)
- [ ] W3. DEPOIMENTOS: seção quebrada. O trilho de nuvens (`rail-a/b`) virou fundo gigante de ~700px e o cartão preenchido é uma caixa creme alta com texto minúsculo no topo, sem a arte `review-card-large`, sem estrelas/avatar visíveis. Redesenhar: cartões de ~320x420 em linha (grid/marquee), fundo `review-card-large`, avatar + @handle + estrelas dentro; trilho de nuvens só como faixa fina (≤160px) atrás
- [ ] W4. CTA FINAL: o título "Comece sua jornada AWS hoje" ultrapassa a moldura da placa `cta-title-plate` (texto sobre a ornamentação) e o retângulo creme atrás da placa permanece. Remover o retângulo creme; texto dentro da área interna lilás (fonte menor ou placa maior); subtítulo em pt-BR (hoje misto EN/PT: "Prepare for AWS certifications…" + "Grátis, sem cartão")
- [ ] W5. FOOTER COPY: a placa da copy está deslocada para a esquerda e o título "Every step counts…" fica cortado/ilegível sobre a moldura; retângulo creme atrás. Mesma solução do W4
- [ ] W6. FOOTER RELEASE: o texto "v2.7.0" cai sobre o laço/ornamento do canto e fica ilegível; mover o texto para a área lisa do pergaminho
- [ ] W7. IDIOMA: a landing abre em inglês apesar de o navegador ser pt-BR? Verificar detecção; strings misturadas EN/PT em CTA/footer
- [ ] W8. ARENA e imagens grandes: no dev, a imagem da arena (PNG 1920x1080 @2x) carrega em faixas por vários segundos. Entregar WebP/AVIF das artes V5 (nenhum `.webp` V5 foi gerado: o Codex não achou o script) e `fetchpriority`/`decoding=async` apropriados; este é o item 1 do sprint (performance)
- [x] W9. Footer: Nimbo agora abaixo dos portais, balão pequeno acima dele sem cobrir botões (visto)

## RODADA 8 (2026-12-17)

- [x] A. WebP em todos os PNG de `public/art` (61 MB -> 11 MB), `<picture>`, lazy, esqueleto (Codex gpt-6.3-astra). Falta medir Lighthouse/3G.
- [x] B. Depoimentos em mural de notas + modal "Ver mural", CTA sem retângulo (máscara CSS), footer sem card de versão e com contraste. Pendente: API só devolve 12 avaliações (`TODO(api)`).
- [ ] C. Níveis fora do container com hover, mural de conquistas maior + grade alinhada + nomes formatados, bug "Ç" nas siglas (pt-BR): NÃO aplicado. Codex bateu o limite de uso até 2026-12-19 01:02. Prompt pronto em scratchpad `codex-prompt8c.md`.
- [ ] D. Capítulo Flashcards redesenhado e fundos por capítulo: depende das artes V6 (`docs/artes/prompts/ASSETS-PROMPTS-V6.md`).
- [ ] Migração das imagens de conquistas/níveis para produção: só com confirmação explícita.
- [ ] Remover `test-review-1` do banco local ao final.

## RODADA 9 (2026-12-17) — fechamento

- [x] Níveis legíveis (cenário de degraus OCULTO temporariamente), conquistas com medalhas nos encaixes (desktop e 375 px), flashcards novos, footer mobile OK.
- [x] 375 e 768 px capturados: hero, depoimentos, conquistas, níveis, CTA, footer sem erro de console.
- [x] Medição (build de produção, Playwright/CDP): desktop 4G LCP 3,3 s, 1,05 MB, 71 req; mobile slow 4G LCP 3,7 s, 0,88 MB; mobile 3G LCP 9,2 s; CLS 0 nos três. Lighthouse não rodou (erro de pacote no Node).
- [x] `test-review-1` removido do banco local.
- [ ] Conquistas da API com disco preto: depende de imagens transparentes em produção (migração só com confirmação).
- [ ] Cenário dos degraus dos níveis, fundos V6, nuvens com alfa: dependem das artes V6.
- [ ] Hover/tooltip dos níveis e medalhas, e o fundo por capítulo: não validados no navegador.
- [ ] Codex volta em 2026-12-19 01:02. `awlq-app/.impeccable/config.json` aparece como exclusão staged: revisar.

## MIGRAÇÃO DE PRODUÇÃO (2026-12-17, autorizada pelo usuário)

- [x] 13 conquistas com arte transparente migradas: PNG 512 enviados a `aws-lab-quest/achievements/v5/<code>.png` (bucket Supabase) e `Achievement.imageUrl`/`supabasePath` atualizados no banco `awlq` da VPS (transação, 13 linhas).
- Rollback: valores antigos em scratchpad `achievements-prod-backup.csv` (id, code, imageUrl, supabasePath); os `.jpg` antigos continuam no Storage.
- [ ] 7 conquistas sem arte V5 e ainda com fundo preto: arquiteto_de_fluxo, estudioso_incansavel, explorador_de_trilhas, guerreiro_da_arena, habito_de_ouro, memoria_de_aco, mestre_do_gap. Gerar com `ACHIEVEMENT-PROMPTS-V2.md` e migrar igual.
- [ ] Níveis (`LevelBadge`): aguardam as imagens de LEVEL-PROMPTS-V1.

## RODADA 10 (2026-12-18)

- [x] Manifestos V5/V6 conferidos no verificador; 70 PNGs V5 e 27 V6, incluindo dimensões `@2x`.
- [x] Landing usa as 7 medalhas novas V5, níveis usam emblemas transparentes, fundos V6 e WebP responsivo; recorte circular das medalhas removido.
- [x] Cartões de certificação ampliados sobre papel pontilhado; nuvens alfa, flashcards, mural e placa escura do footer permanecem ligados às artes V6.
- [x] `bun run lint`, `bun test scripts/landing.test.ts` (7 testes) e `bun run build` passaram.
- [~] LCP: preload responsivo do céu e fetch priority já existem; medição e identificação do elemento atual não conferidas porque o Chromium Playwright foi bloqueado pela revisão de execução.
- [~] Capturas/hover/tooltip, cenas de capítulo, Nimbo animado e ausência de erros de console em 1440, 768 e 375 px: não conferidos visualmente pelo mesmo bloqueio.

## RODADA 11 (2026-12-18) — ajustes visuais para viewport baixo

- [x] Hero preservado; capítulos usam altura dinâmica, marcação `.chapter-props .story-anchor` casa com os seletores finais e dimensiona Nimbo por `svh`/`vw`. `NimboSprite` usa folhas existentes em `public/art/v2/nimbo/` como fallback; os metadados e duração por pose mantêm a animação quando movimento reduzido não está ativo.
- [x] Biblioteca corrigida na RODADA 11b: `library/book-open` não consta nos manifestos, então as capas usam a imagem estática `badge-book.png`; `.library-items` ocupa a largura inteira, usa `auto-fit/minmax(220px, 1fr)` (quatro colunas em desktop, duas em tablet, uma em mobile) e os cartões têm altura natural. Removida a linha `1fr` que esticava os cartões.
- [x] Métricas: `Stats.tsx` marca `.stats-section`/`.stat`; estilos correspondem, valores não são ocultados por reveal e o GSAP inicia apenas barra/contador ao entrar na viewport. Depoimentos: `ReviewsMarquee.tsx` marca `.landing-reviews`, `.landing-reviews-window` e `.landing-reviews-track`; estilos do mural e animação correspondem, sem estado inicial de opacidade que esconda os cartões.
- [x] Certificações: `.cert-code` está antes do título na marcação e ocupa linha própria; grade mantém colunas/linhas uniformes, altura pelo conteúdo e scroll-snap quando necessário.
- [x] CTA final e capítulos mantêm as regras responsivas da RODADA 11. Footer corrigido na RODADA 11b: spritesheet V4 de Nimbo e links confirmada no manifesto; Nimbo tem quadro de sono visível/animado, balão centrado acima e cinco links viraram pílulas compactas com ícones; palco cobre a altura do footer.
- [ ] Validação visual pelo usuário em 1365×650; Chromium indisponível no sandbox. Não inferir aprovação visual a partir do build.
- [x] `bun run lint`, `bun test scripts/landing.test.ts` (7 testes) e `bun run build` passaram nesta rodada. A remoção do `dist/` foi solicitada ao sandbox, mas o pedido de execução foi rejeitado; pasta ainda presente.
