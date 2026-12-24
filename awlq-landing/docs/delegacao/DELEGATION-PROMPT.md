# Prompt de delegação — Landing v2 (NÃO executar antes das imagens)

**Pré-requisitos (checar antes de disparar):**

1. Imagens geradas conforme `docs/artes/prompts/ASSETS-PROMPTS.md` e copiadas para `awlq-landing/public/art/` (pelo menos hero 1–5, mascote, ícones, stats; o resto pode vir depois e o agente deve tratar ausência com fallback).
2. MCP do Magic UI: **configurado no escopo do projeto** em `awlq-landing/.mcp.json` (servidor `magicui`, `@magicuidesign/mcp`). Aprovar o servidor ao abrir a sessão dentro de `awlq-landing/`. (O comando `install claude` do CLI só escreve no Claude _Desktop_, por isso não foi usado.)
3. Branch `landing-refractor` limpa e atualizada com `origin/main`.

**Decisões fechadas:** tema **claro** (creme/azul-céu); mascote **Nimbo**, uma nuvem pixel carismática; Magic UI no projeto da landing; landing conversa com o app **pela rede interna do Docker** (nginx da landing faz proxy same-origin de `/api/public/landing` → `rt-awslq-app:3000`, já feito em `nginx.conf`), e há **tela de loading** enquanto os dados chegam.

**Como disparar:** Agent tool, `model: haiku`, `effort: low`, em duas fases (A = app/dados, B = landing), na ordem. Eu (Claude principal) reviso entre as fases.

---

## FASE A — Endpoint centralizado no app (`awlq-app`)

```
Trabalhe em /mnt/e/WorkSpace/STUDY/extensions/lab-gamification/aws-lab-quest/awlq-app (Next.js App Router, Bun, TypeScript). ANTES de escrever código Next, leia AGENTS.md e o guia relevante em node_modules/next/dist/docs/ (esta versão tem breaking changes). Leia também ../CLAUDE.md. NÃO faça git commit/push. Use bun, nunca npm. Código em inglês, textos ao usuário em pt-BR.

Objetivo: UM endpoint público e centralizado que alimenta a landing (que roda em outra origem).

1. Criar src/lib/public-landing.ts exportando o registro central de features do app (fonte única da verdade): array tipado { key, group: "estudar"|"competir"|"evoluir"|"comunidade", title, description, href, icon }. Cubra TODAS as features existentes em src/app/(app)/: simulado, lab, kc, arena, trilhas, jornada, revisao, flashcards, biblioteca, mentor, quiz-diario, desafio-semanal, leaderboard, achievements, noticias, changelog, sprint, players. Confira cada pasta para escrever descrições fiéis ao que a feature realmente faz (leia os screens/ de cada uma); não invente funcionalidade. Copy curta, empolgante, pt-BR.
2. Criar GET /api/public/landing (src/app/api/public/landing/route.ts) retornando JSON:
   { version: APP_VERSION (de src/lib/app-version.ts),
     certifications: [{ code, name, examLevel, badgeImageUrl }]   // reutilize listActiveCertificationPresets de src/lib/certification-service.ts, só campos públicos
     features: <registro acima>,
     stats: { questions, simulados, users, certifications } }      // contagens REAIS via prisma (apenas aprovados/ativos), sem números inventados
   - Cache: use cacheGetOrSet (src/lib/cache.ts) com TTL curto e header Cache-Control: public, s-maxage=300, stale-while-revalidate=3600.
   - CORS: o tráfego normal é same-origin via proxy do nginx da landing (rede interna), então NÃO exija CORS. Mesmo assim, se a env LANDING_ORIGIN estiver definida, responda Access-Control-Allow-Origin com esse valor e trate OPTIONS (útil no dev local, landing :5173 → app :3000). Nunca "*" com credenciais.
   - Não vazar dados pessoais nem ids internos.
3. Adicionar "/api/public/landing" em PUBLIC_API_EXACT de src/proxy.ts.
4. Adicionar LANDING_ORIGIN (opcional, só dev) em .env.example (e no docker-compose.yml do serviço rt-awslq-app, com default vazio).
5. Teste vitest em src/__tests__/public-landing.test.ts seguindo o padrão de arena.test.ts (mockar prisma): garante shape da resposta e que nenhuma feature fica sem title/href.
6. Rodar: bunx tsc --noEmit, bun run lint, bun run test (apenas o arquivo novo + typecheck completo). Corrigir até passar.

Responda com: arquivos criados/alterados e a SAÍDA REAL dos comandos.
```

---

## FASE B — Landing v2 (`awlq-landing`)

```
Trabalhe SOMENTE em /mnt/e/WorkSpace/STUDY/extensions/lab-gamification/aws-lab-quest/awlq-landing (Vite + React 19 + TS; deps: react, lenis, gsap). NÃO toque em awlq-app/awlq-worker. NÃO faça commit/push. Use bun, nunca npm. Código em inglês, copy visível em pt-BR. Não adicione Tailwind. Novas deps permitidas: apenas @fontsource/press-start-2p e @fontsource/nunito-sans (fontes self-hosted). Leia primeiro: src/smooth-scroll.ts, src/styles.css, src/sections/*, docs/artes/prompts/ASSETS-PROMPTS.md, e os arquivos em public/art/ (liste o que realmente existe).

## Tema
Tema CLARO: fundo creme (--pixel-bg/--pixel-card) e azul-céu; NÃO use fundo escuro, exceto o footer (footer-night.png, violeta escuro) e o passo 2 da Jornada (interior).

## Referência de experiência
https://inspomcp.dev/screens/cofounder-co (cofounder.co): menu fixo no topo com logo à esquerda; headline à esquerda em 3 linhas; subtítulo; DOIS CTAs (primário sólido + secundário ghost) no estilo pixel (borda 2px, sem border-radius, sombra dura sem blur); hero (tema CLARO, dia, céu azul/creme) com cena pixel-art grande ocupando ~65% direita/baixo e cartões de status ("Missão concluída +120 XP", "Simulado em andamento", "Nova conquista") flutuando/"saindo" do notebook do mascote; muito respiro; depois bento grid.

## Identidade (igual ao app)
- Fontes: "Press Start 2P" para UI/labels/botões/títulos curtos (SEMPRE maiúsculas, tracking largo, tamanhos pequenos — é pesada); "Nunito Sans" para qualquer texto de leitura. Importe via @fontsource.
- Tokens: espelhe os --pixel-* do app (awlq-app/src/app/globals.css): card creme #fff8ea, borda #2f2a23, primary #e06700, accent #008f52 + roxo/ciano da logo. Declare como CSS vars --pixel-* na landing e use só elas.
- Cards/botões: borda 2px, SEM border-radius, sombra dura "4px 4px 0 0" sem blur (como PixelCard/PixelButton do app).
- Logo: copie awlq-app/public/logo.png para public/logo.png. Deve estar MUITO presente: no nav (altura ~48px), no hero (grande, com leve flutuação), no footer e como favicon (copie também favicon.ico, icon.png, apple-touch-icon.png para public/ e linke no index.html — isso resolve o 404 de favicon).

## Dados (centralizados, nada hardcoded)
- Crie src/services/landing-api.ts (sem fetch dentro de componentes). GET `${VITE_API_URL}/api/public/landing` (VITE_API_URL default "" = mesma origem: em produção o nginx da landing já faz proxy para o app pela rede interna do Docker; em dev, configure o proxy do Vite em vite.config.ts: `server.proxy['/api/public/landing'] → http://localhost:3000`, e documente em .env.example). NÃO use hostnames internos (rt-awslq-app) no código do browser. Tipos TS espelhando a resposta: { version, certifications[{code,name,examLevel,badgeImageUrl}], features[{key,group,title,description,href,icon}], stats{questions,simulados,users,certifications} }.
- Um único hook useLandingData() com cache em memória + estados loading/erro e **timeout de 8s** (AbortController); em erro, snapshot estático mínimo em src/data/fallback.ts (SEM números fabricados: esconda os cards de métricas se não houver dado real).
- **Tela de loading (obrigatória):** componente `src/components/LoadingScreen.tsx` em tela cheia (fundo creme, logo no topo, Nimbo animado via public/art/mascot-loading.png com CSS steps(6), barra de XP pixel que enche, texto "CARREGANDO AVENTURA..." em Press Start 2P). Enquanto useLandingData() está em loading (ou até as fontes + hero-sky carregarem, o que demorar mais, com mínimo de 600ms para não piscar), renderiza SOMENTE ela e trava o scroll (não inicialize Lenis/ScrollTriggers antes). Ao terminar: fade-out (opacity, 300ms) e chamar ScrollTrigger.refresh(). Em erro/timeout: sai do loading e segue com o fallback (sem bloquear a página). Reduced-motion: sem animação de frames, só a barra estática. A11y: role="status", aria-live="polite", aria-busy no root.
- Marquee de certificações: usa certifications (código em fonte pixel + nome em Nunito + badge via <img src=badgeImageUrl loading="lazy" decoding="async" width/height>; fallback para ícone `certificacoes` se a URL falhar — onError). Duplicar a lista para loop contínuo, pausa no hover, mask-image nas bordas, respeitar reduced-motion.
- Features: renderize TODAS as features do endpoint, agrupadas por group (abas ou colunas: Estudar / Competir / Evoluir / Comunidade), cada card com o ícone de public/art/icons/<icon>.png (fallback emoji), título, descrição e link para `${VITE_APP_URL}${href}`. Headline nova da seção (troque "Tudo que um jogo de verdade tem."): "Cada resposta vale XP. Cada fase, um passo até a sua certificação." e subtítulo: "Simulados, trilhas, arena e mentor IA no mesmo jogo — escolha como quer subir de nível."
- Versão: exiba "v{version}" no footer vinda do endpoint (fallback: import.meta.env.VITE_APP_VERSION injetado no build, se existir).

## Seções
1. Nav fixo (logo grande, links âncora, "Entrar" ghost + "Criar conta" primário; auto-hide ao rolar para baixo, volta ao rolar para cima).
2. Hero estilo cofounder.co com as 5 camadas public/art/hero-*.png em PARALLAX duplo (ponteiro + scroll com ScrollTrigger scrub, velocidades diferentes por camada), mascote Nimbo, uma nuvem pixel (mascot-idle.png, 4 frames via CSS steps(); mascot-cheer.png ao completar métricas/CTA), cartões de status flutuantes saindo do Nimbo (a nuvem mascote; HTML, animação GSAP em loop leve), sprites decorativos (coin/sparkle/cloud) flutuando e reagindo ao ponteiro, starfield opcional por cima do céu. LCP: <link rel="preload"> do hero-sky; demais camadas lazy. Reaproveite sections/StarField.tsx se fizer sentido.
3. Marquee de certificações (acima).
4. Métricas MAIS EXPRESSIVAS: 4 cards "pixel" com ícone sprite (public/art/stats/*), número gigante em fonte pixel com contagem animada (rolagem estilo contador de placar), barra de XP que enche ao entrar na tela, pulo/“pop” + sparkles ao terminar a contagem, leve tilt no hover, cada card com cor de destaque própria. Valores = stats do endpoint.
5. Features agrupadas (acima), com reveal escalonado e tilt/brilho via CSS vars (como já existe em Features.tsx).
6. Jornada pinned em 3 passos usando journey-1/2/3.png como imagem do passo ativo com crossfade; manter o que já funciona em Journey.tsx.
7. Faixa "Arena" com arena-boss.png reagindo ao ponteiro (olhos/inclinação) + collage-badges.png em parallax suave.
8. CTA final com cta-sunrise.png de fundo, copy forte (ex.: "Sua próxima certificação começa com um clique em START.") e dois CTAs.
9. Footer elaborado: logo grande, copy do app (1 frase de proposta + aviso "Projeto independente, sem afiliação com a AWS."), CTA "Criar conta grátis" + "Entrar", colunas de links (Produto: features principais; Recursos: Changelog, Privacidade; Comunidade: GitHub se houver), footer-night.png ao fundo, "v{version}" e © ano.
Dividers: divider-clouds/grass.png entre seções claras/escuras.

## Reaproveitar imagens da landing antiga (se fizer sentido)
Existem em awlq-app/public: landing/cityscape-1.png (2.8MB), landing/cityscape-2.png (2.3MB), landing/ruins-1.png (3MB), px-city-3..6.png, backgrounds/arena/*.jpg. NUNCA use px-city-1/2 (17.7MB e 3MB). Se o ImageMagick/cwebp existir na máquina, converta o que for usar para WebP ≤ 300KB (largura máx 1920) em public/art/legacy/ e use como textura de fundo de seções (ex.: ruins-1 no bloco da Jornada, arena jpg atrás da faixa Arena) — somente onde ficar coerente com a arte nova; senão, ignore e diga no relatório. Não copie arquivos grandes sem converter.

## Magic UI
O MCP do Magic UI está em .mcp.json do projeto (servidor "magicui"); verifique se as ferramentas (nomes com "magicui") estão disponíveis para você. Se SIM: use os componentes equivalentes (marquee, number-ticker, bento-grid, border-beam, particles) como referência, MAS porte a lógica para CSS/GSAP deste projeto (sem Tailwind, sem motion). Se NÃO: escreva você mesmo; diga no relatório que o MCP não estava disponível.

## Requisitos transversais
- Lenis + GSAP já configurados em src/smooth-scroll.ts: mantenha; todo GSAP dentro de gsap.context com revert; ScrollTrigger.refresh após imagens carregarem.
- prefers-reduced-motion: sem parallax, sem pin, sem loops; conteúdo estático legível.
- Performance: JS ≤ 150KB gzip; imagens abaixo da dobra com loading="lazy"; só animar transform/opacity; pausar loops fora da tela (IntersectionObserver).
- A11y: landmarks, contraste AA, foco visível, alt descritivo (ou alt="" + aria-hidden em decorativos), botões ≥ 44px, texto de leitura em Nunito ≥ 16px.
- Mobile-first: validar em ~375px (hero empilha: texto em cima, cena embaixo; marquee e grupos de features sem overflow horizontal).
- PROIBIDO inventar números, depoimentos ou logos de clientes.

## Verificação (obrigatória, cole as saídas reais)
1. `bun run build` limpo (tsc + vite). Apague dist/ ao final.
2. Se houver chrome-devtools MCP: suba `bunx vite preview --port 4173`, tire screenshots em 1280×800 e na menor largura possível, confira console sem erros, ausência de overflow horizontal (document.documentElement.scrollWidth <= innerWidth) e encerre o preview pela porta (não use pkill -f).
3. Relatório: arquivos criados/alterados, o que NÃO foi feito, imagens ausentes tratadas com fallback, e ressalvas.
```

---

## Pontos que eu (Claude principal) reviso depois de cada fase

- Fase A: nenhum dado sensível no endpoint, CORS restrito, descrições fiéis às features reais, testes passando.
- Fase B: fontes/tokens iguais aos do app, logo presente em nav/hero/footer, nada hardcoded vindo da API, métricas sem números falsos, reduced-motion, peso do bundle e das imagens.
- Tela de loading: aparece, não pisca (<600ms), libera o scroll e o Lenis só depois; em erro/timeout cai no fallback sem travar.
- Landing busca dados só via `/api/public/landing` same-origin (nada de hostname interno no bundle): conferir com `grep -r rt-awslq dist/` (deve ser vazio).
- Tema claro respeitado e Nimbo presente (hero, loading, cheer).
- Pendente de você: domínio final do app (só para `VITE_APP_URL`, links de "Entrar/Criar conta") e se o proxy reverso vai servir a landing em `/`.
