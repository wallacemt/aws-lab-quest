# Dossier de Création — Reestruturação da Landing Page

**Projeto:** AWS Lab Quest  
**Issue:** #83 — [VINCI] Reestruturação da Landing Page  
**Epic pai:** #81 — [EPIC] Reestruturação visual — itens delegados ao Vinci  
**Autor:** Vinci Agent (Direção de Arte & UX)  
**Status:** Pronto para aprovação  
**Destino:** Consumo pelo Neo Agent (implementação)  
**Idioma:** pt-BR

---

## 1. Visão Geral

A Landing Page do AWS Lab Quest é o primeiro ponto de contato do usuário com o produto. Hoje ela cumpre o papel funcional (apresentar o app, captar cadastros e logar usuários), mas está visualmente datada, sem fluidez de navegação e sem métricas reais que comprovem o valor do produto.

Este dossier propõe a reestruturação geral da landing — hero, navbar e conteúdo principal (footer fora de escopo), mantendo os vídeos atuais — com:

- **Lenis** como efeito de scroll global em todo o app (não só na landing)
- Animações de entrada e micro-interações inspiradas no estilo do designer **emil@emilkowalski**
- Métricas reais (soma de XP de usuários, usuários cadastrados, simulados concluídos etc.)
- Conversão opcional de imagem de referência em modelo 3D via **img2threejs** (condicionada ao envio de uma imagem de referência pelo usuário)

---

## 2. Análise do Estado Atual

### 2.1 O que existe hoje

A landing está em `awlq-app/src/features/landing/` e se compõe de:

| Seção | Arquivo | Descrição |
|-------|---------|-----------|
| Compositor | `LandingPage.tsx` | Orquestra as 6 seções, recebe `session` |
| CSS | `landing.css` | Tokens, animações (cloud-float, smoke-alt, blink, bounce, online-pulse) |
| Header | `sections/LandingHeader.tsx` | Header fixo (`fixed top-0`), logo AWSLQ, links Entrar/Criar Conta ou menu de usuário. **Sem auto-hide no scroll** |
| Hero | `sections/HeroSection.tsx` | Background blur `/landing/cityscape-1.png`, scanlines, smoke puffs, cloud card glassmorphism, stats com `useCountUp` (questões, modos, leaderboard live via `/api/online/count`), CTAs por auth state, indicador de scroll (ChevronDown) |
| Mission | `sections/MissionSection.tsx` | 3 cards (Prática ativa, Gamificação, IA adaptativa) + social proof bar |
| Features | `sections/FeaturesSection.tsx` | 6 cards de modos de estudo (Lab Quest, KC, Simulado, Revisão IA, Jornada do Herói, Leaderboard Live) |
| Demo Vídeos | `sections/DemoVideosSection.tsx` | 3 vídeos YouTube em iframes dentro de `.crt-frame` |
| CTA | `sections/CTASection.tsx` | CTA final, créditos GitHub, copyright "AWS QUEST © 2025" |

### 2.2 O que funciona

- Estrutura por seções já está modularizada em componentes individuais
- Cores e tokens do design system (`--pixel-primary` = #f97316, `--pixel-card`, `--pixel-border`, etc.) já estão definidos em `globals.css`
- Componentes reutilizáveis existem: `PixelCard`, `PixelButton`, `PixelDialog`
- Componentes lucide-react já usados para ícones
- Estatísticas animadas com `useCountUp` já implementadas no Hero
- Contador online via `/api/online/count` já disponível

### 2.3 O que está datado / problemas

1. **Sem Lenis** — scroll nativo do navegador, sem suavidade ou controle de entrada ao scroll
2. **Header fixo estático** — não esconde ao scroll para baixo nem reaparece ao scroll para cima (auto-hide solicitado no issue #85, mas relevante aqui como parte da navbar)
3. **Métricas são placeholders ou parciais** — `useCountUp(1000)` é um número fixo simulado, não dados reais do banco
4. **Animações limitadas** — smoke puffs e cloud float são loop contínuo, sem animação de entrada ao carregar ou ao scroll
5. **Sem hierarquia visual imersiva** — seções empilhadas sem transição entre elas
6. **Vídeos em iframe YouTube** — funcional, mas sem envoltório temático aprimorado
7. **Não responsivo em todos os breakpoints** — grid de features e mission usa `sm:grid-cols-3` mas poderia ter mais cuidados mobile

---

## 3. Problemas e Oportunidades

### Problemas

| ID | Problema | Impacto |
|----|----------|---------|
| P-01 | Scroll nativo sem suavidade | UX menos refinada, sensação de "site antigo" |
| P-02 | Header nunca some | Ocupa espaço vertical desnecessário em mobile e desktop |
| P-03 | Métricas simuladas | Não transmite confiança nem prova social real |
| P-04 | Sem animação de entrada | A página "aparece" de uma vez, sem cerimônia |
| P-05 | Seções estáticas | Não há progressão visual à medida que o usuário desce a página |

### Oportunidades

| ID | Oportunidade | Ganho |
|----|--------------|-------|
| O-01 | Lenis global | Scroll suave, animações baseadas em scroll, app mais moderno |
| O-02 | Navbar com auto-hide | Mais área de conteúdo, comportamento esperado em apps modernos |
| O-03 | Métricas reais (XP, usuários, simulados) | Prova social, credibilidade, atração de novos usuários |
| O-04 | Animações de entrada (estilo emil@emilkowalski) | Primeira impressão marcante, identidade visual forte |
| O-05 | Modelo 3D opcional via img2threejs | Diferenciação visual, elemento icônico na hero |

---

## 4. Direção Visual Proposta

### 4.1 Princípios

- **Reuso antes de criar novo**: aproveitar `PixelCard`, `PixelButton`, `PixelDialog` e tokens `--pixel-*`
- **Inglês em código, português em conteúdo**: nomes de variáveis/componentes em inglês; strings visíveis ao usuário em PT-BR
- **Pixel-art RPG como identidade**: manter a estética retrô, mas com polimento (suavidade nas animações, não nos elementos visuais)
- **Mobile-first**: toda seção deve funcionar em telas pequenas antes de desktop

### 4.2 Cores e tokens

Manter os tokens existentes de `globals.css`:

| Token | Valor atual | Uso |
|-------|-------------|-----|
| `--pixel-primary` | #e06700 / #f97316 | CTAs, destaques, bordas ativas |
| `--pixel-accent` | #008f52 | Sucesso, online, positivos |
| `--pixel-bg` | #efe8d6 (claro) / #0a0e1a (escuro) | Fundo geral |
| `--pixel-card` | #fff8ea / rgba(10,14,26,0.82) | Cards, seções |
| `--pixel-border` | #2f2a23 / #1e293b | Bordas dos componentes |
| `--pixel-shadow` | #2f2a23 | Sombras hard-offset |
| `--pixel-text` | #14141f / #e2e8f0 | Texto principal |
| `--pixel-subtext` | #544f46 / #e2e8f0 | Texto secundário |

### 4.3 Tipografia

- **UI chrome (labels, botões, badges, HUD)**: `Press Start 2P` (`font-mono`), uppercase, tracking wide
- **Leitura (títulos, parágrafos, descrições)**: `Nunito Sans` (`font-body` / `font-reading`)

### 4.4 Animações e micro-interações

Inspiradas no estilo de **emil@emilkowalski** (animações suaves, baseadas em scroll, entradas escalonadas, estados hover refinados):

- **Entrada da página**: elementos aparecem com fade + translate-y suave, escalonado por seção
- **Scroll com Lenis**: suave, com controle de `lerp` para não ficar muito lento nem muito rápido
- **Hover em cards**: elevação suave (translate-y -4px), borda muda para `--pixel-primary`, glow sutil
- **CTAs**: pressionamento leve ao clique (scale 0.98), preenchimento progressivo
- **Contadores animados**: `useCountUp` mantido, mas acionado quando a seção entra no viewport (Intersection Observer + Lenis)

---

## 5. Especificação por Seção

### 5.1 Navbar (LandingHeader)

**Local:** `awlq-app/src/features/landing/sections/LandingHeader.tsx`

**Mudanças:**
- Converter header fixo estático para componente que **esconde ao scroll para baixo** e **reaparece ao scroll para cima** (auto-hide), controlado pelo Lenis scroll event
- Manter logo AWSLQ à esquerda
- Manter links de auth (Entrar / Criar Conta) quando não logado
- Manter "Ir para o App" + menu de usuário quando logado
- Adicionar indicador visual de scroll (progress bar sutil no topo ou sombra dinâmica)
- Manter z-index acima do conteúdo

**Critérios de aceite:**
- [ ] Header some quando o usuário rola para baixo
- [ ] Header reaparece quando o usuário rola para cima
- [ ] Transição suave (não instantânea), coordenada com Lenis
- [ ] Não há "salto" de layout quando o header some/reaparece

### 5.2 Hero

**Local:** `awlq-app/src/features/landing/sections/HeroSection.tsx`

**Mudanças:**
- Manter background blur `/landing/cityscape-1.png` e scanlines
- **Adicionar modelo 3D opcional** via img2threejs (veja seção 9) — se o usuário fornecer imagem de referência, converte para Three.js e posiciona como elemento flutuante ao lado do cloud card
- Manter smoke puffs, mas reduzi-los (menos poluição visual)
- **Animação de entrada**: título, subtitle, CTAs e stats aparecem escalonados ao carregar a página
- **Stats reais**: substituir `useCountUp(1000)` fixo por dados reais da API:
  - Total de questões (do banco)
  - Modos de estudo (fixo: 6)
  - Usuários online (manter `/api/online/count`)
  - **Nova métrica**: soma de XP de usuários (novo endpoint)
  - **Nova métrica**: usuários cadastrados (novo endpoint)
  - **Nova métrica**: simulados concluídos (novo endpoint)
- Manter CTAs por auth state
- Manter indicador de scroll (ChevronDown)

**Critérios de aceite:**
- [ ] Elementos do hero entram com animação escalonada ao carregar
- [ ] Métricas exibidas vêm de endpoints reais, não de valores fixos simulados
- [ ] Modelo 3D (se fornecido) não quebra o layout em mobile

### 5.3 Mission

**Local:** `awlq-app/src/features/landing/sections/MissionSection.tsx`

**Mudanças:**
- Manter 3 cards, mas adicionar **animação de entrada ao scroll** (cada card entra quando atinge o viewport)
- Manter social proof bar
- Adicionar ícones ou ilustrações sutis que reforcem cada valor
- Melhorar legibilidade do texto (largura limitada de leitura)

**Critérios de aceite:**
- [ ] Cada card anima ao entrar no viewport (via Lenis + Intersection Observer)
- [ ] Texto permanece legível em todos os breakpoints

### 5.4 Features

**Local:** `awlq-app/src/features/landing/sections/FeaturesSection.tsx`

**Mudanças:**
- Manter 6 cards, mas adicionar **animação de entrada escalonada** (um a um ao scroll)
- Manter card destacado (Simulado) com glow sutil
- Adicionar tooltip ou micro-interação ao hover que revele mais detalhes do modo

**Critérios de aceite:**
- [ ] Cards aparecem escalonadamente ao scroll
- [ ] Hover nos cards é perceptível e suave

### 5.5 Demo Vídeos

**Local:** `awlq-app/src/features/landing/sections/DemoVideosSection.tsx`

**Mudanças:**
- **Manter os 3 vídeos do YouTube atuais** (conforme solicitado no issue)
- Melhorar o envoltório `.crt-frame` com borda pixel-art mais pronunciada
- Adicionar legenda ou título abaixo de cada vídeo que apareça no hover
- Manter fundo `/backgrounds/px-city-3.png`

**Critérios de aceite:**
- [ ] Os mesmos 3 vídeos do YouTube continuam funcionando
- [ ] Qualquer envoltório novo não quebra o iframe

### 5.6 CTA

**Local:** `awlq-app/src/features/landing/sections/CTASection.tsx`

**Mudanças:**
- Manter copy e CTAs
- Adicionar animação de entrada ao scroll
- Footer (link GitHub + copyright) permanece fora de escopo de redesign, mas pode receber ajustes visuais menores para casar com a nova estética

**Critérios de aceite:**
- [ ] CTA anima ao entrar no viewport
- [ ] Botões continuam funcionando (links /register, /login, /home)

---

## 6. Lenis como Scroll Global

### 6.1 O que muda

O Lenis deve ser instalado como dependência e configurado **uma única vez no nível do app** (layout raiz ou provider global), não apenas na landing.

**Arquivos a tocar:**
- `awlq-app/package.json` — adicionar `lenis` (ou `lenis@latest`)
- `awlq-app/src/app/layout.tsx` ou novo `awlq-app/src/providers/LenisProvider.tsx` — inicializar o Lenis
- `awlq-app/src/app/globals.css` — garantir `html { scroll-behavior: auto }` (Lenis gerencia o scroll)

### 6.2 Impacto cross-cutting

- Todas as páginas do app herdam o scroll suave (não só a landing)
- Componentes que usam `window.scrollTo` ou `scrollIntoView` precisam ser revisados para usar `lenis.scrollTo`
- Animações de entrada baseadas em scroll funcionam em qualquer página, não só na landing

### 6.3 Configuração sugerida

```ts
new Lenis({
  lerp: 0.1,        // suavidade (0.08–0.12 é ideal)
  smoothTouch: true, // suave em mobile também
  smoothWheel: true,
})
```

**Critérios de aceite:**
- [ ] Lenis instalado e ativo em todo o app
- [ ] Scroll é suavemente perceptível (não instantâneo, não travado)
- [ ] `window.scrollTo` substituído por `lenis.scrollTo` onde aplicável
- [ ] Não há conflito com navegação do Next.js (router)

---

## 7. Componentes

### 7.1 A reaproveitar (design system existente)

| Componente | Arquivo | Uso na landing |
|------------|---------|----------------|
| `PixelCard` | `awlq-app/src/components/ui/pixel-card.tsx` | Cards de Mission e Features |
| `PixelButton` | `awlq-app/src/components/ui/pixel-button.tsx` | CTAs do Hero e CTA |
| `PixelDialog` | `awlq-app/src/components/ui/pixel-dialog.tsx` | Modais futuros (se houver) |
| Tokens `--pixel-*` | `awlq-app/src/app/globals.css` | Todas as cores, borders, sombras |
| Ícones lucide-react | — | Target, Zap, BarChart3, etc. |

### 7.2 Novos a criar

| Componente | Propósito | Arquivo sugerido |
|------------|-----------|------------------|
| `ScrollReveal` | Wrapper que anima filhos ao entrar no viewport (via Lenis + Intersection Observer) | `awlq-app/src/components/ui/scroll-reveal.tsx` |
| `AutoHideHeader` | Header com comportamento esconde/reaparece no scroll | `awlq-app/src/components/ui/auto-hide-header.tsx` |
| `RealStat` | Exibe métrica real com animação `useCountUp` acionada por scroll | `awlq-app/src/components/ui/real-stat.tsx` |
| `ThreeModel3D` (opcional) | Renderiza modelo 3D via Three.js (img2threejs) | `awlq-app/src/components/ui/three-model-3d.tsx` |

---

## 8. Critérios de Aceite (Global)

- [ ] Landing Page reestruturada em hero, navbar, mission, features, demo vídeos, CTA
- [ ] Footer mantido sem alterações estruturais
- [ ] Vídeos do YouTube atuais preservados
- [ ] Lenis ativo globalmente no app
- [ ] Navbar com auto-hide (esconde scroll baixo, aparece scroll cima)
- [ ] Métricas reais (XP, usuários, simulados) exibidas no Hero
- [ ] Animações de entrada em todas as seções (estilo emil@emilkowalski)
- [ ] Design system respeitado (tokens `--pixel-*`, `PixelCard`, `PixelButton`)
- [ ] Responsivo: mobile-first, breakpoint em 768px
- [ ] Build limpo: `npm run build`, `npm run lint`, `npx tsc --noEmit` passam

---

## 9. Notas de Implementação para o Neo Agent

### 8.1 Arquivos principais a tocar

```
awlq-app/src/features/landing/LandingPage.tsx        # compositor (ajustar seções)
awlq-app/src/features/landing/sections/LandingHeader.tsx  # navbar auto-hide
awlq-app/src/features/landing/sections/HeroSection.tsx    # hero + métricas reais + modelo 3D opcional
awlq-app/src/features/landing/sections/MissionSection.tsx # animação de entrada
awlq-app/src/features/landing/sections/FeaturesSection.tsx# animação de entrada escalonada
awlq-app/src/features/landing/sections/DemoVideosSection.tsx # envoltório aprimorado
awlq-app/src/features/landing/sections/CTASection.tsx     # animação de entrada
awlq-app/src/features/landing/landing.css                 # tokens e animações
awlq-app/src/app/globals.css                              # Lenis CSS se necessário
awlq-app/package.json                                     # dependência lenis
```

### 8.2 Novos arquivos a criar

```
awlq-app/src/components/ui/scroll-reveal.tsx
awlq-app/src/components/ui/auto-hide-header.tsx
awlq-app/src/components/ui/real-stat.tsx
awlq-app/src/components/ui/three-model-3d.tsx   # opcional, só se img2threejs for usado
awlq-app/src/providers/LenisProvider.tsx        # ou inserir no layout.tsx
```

### 8.3 Endpoints de métricas reais (a criar ou expor)

O backend deve expor (ou já expor) dados para o Hero:

- `GET /api/metrics/total-xp` — soma de XP de todos os usuários
- `GET /api/metrics/total-users` — quantidade de usuários cadastrados
- `GET /api/metrics/total-simulados` — quantidade de simulados concluídos

Se não existirem, o Neo deve criar as rotas API correspondentes ou reutilizar agregações existentes no Prisma.

### 8.4 Comandos de validação (antes de PR)

```bash
cd awlq-app
npm run lint
npx tsc --noEmit
npm run build
npm run test
```

---

## 10. Referências Externas

### 10.1 Designer de referência: emil@emilkowalski

O dossier registra a intenção de usar as referências de animação e interação do designer **emil@emilkowalski** como inspiração para:

- Animações de entrada (fade + translate-y escalonado)
- Micro-interações sutis em hover e clique
- Transições baseadas em scroll

Isso é uma **direção de estilo**, não uma cópia de componentes específicos.

### 10.2 img2threejs — conversão opcional de imagem em 3D

**Ferramenta:** https://github.com/img2threejs/img2threejs

**Condição:** A conversão de uma imagem de referência em modelo 3D Three.js **só acontece se o usuário fornecer primeiro uma imagem de referência**. O dossier registra essa possibilidade como **opcional e condicionada**.

**Se o usuário enviar uma imagem:**
1. O Neo (ou um agente de design) usa img2threejs para gerar o modelo 3D
2. O modelo é posicionado na seção Hero como elemento flutuante ao lado do cloud card
3. Fallback: se não houver imagem, o hero segue sem o elemento 3D, sem prejuízo ao layout

---

## 11. Próximos Passos

1. **Aprovação do Dossier** — revisar com o stakeholder (usuário)
2. **Criar branch** — `feat/landing-redesign-vinci` a partir de `main`
3. **Implementação** — Neo Agent executa baseado neste dossier
4. **Review de design** — Vinci valida a implementação contra o dossier
5. **QA** — Agent Smith valida bugs, regressões e critérios de aceite
6. **PR** — merge contra `main` com review obrigatório

---

*Este dossier foi produzido sob a persona do Vinci Agent (Direção de Arte & UX) e está pronto para consumo pelo Neo Agent.*