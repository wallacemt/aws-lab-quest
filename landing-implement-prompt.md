# Tarefa: Reestruturação da Landing Page (issue #83, epic #81)

## Objetivo

Implementar a reestruturação da Landing Page do AWS Lab Quest, conforme o Dossier de Création em `docs/dossier-landing-page-vinci.md`, aplicando apenas elementos e efeitos adicionais sem reescrever tudo do zero.

## Contexto do projeto

- **Stack**: Next.js App Router, Tailwind, shadcn/Radix, Better Auth, Prisma + Supabase, OpenRouter para IA, Bun como gerenciador de pacotes
- **Estética**: retro/pixel-art RPG — fontes Press Start 2P (UI chrome) + Nunito Sans (leitura), borders hard (2px, sem border-radius), box-shadows hard-offset sem blur, tokens CSS `--pixel-*`, componentes `PixelCard` e `PixelButton`
- **Convenção**: Inglês em código, português em conteúdo visível ao usuário
- **Gerenciador**: `bun` (fallback `npm`)
- **Diretório de trabalho**: `awlq-app/`

## Escopo

### Arquivos a ALTERAR:

1. `awlq-app/src/features/landing/LandingPage.tsx` — ajustar seções (adicionar ScrollReveal wrapper, RealStat para métricas)
2. `awlq-app/src/features/landing/sections/LandingHeader.tsx` — converter para auto-hide no scroll (esconde rolando pra baixo, reaparece rolando pra cima)
3. `awlq-app/src/features/landing/sections/HeroSection.tsx` — animação de entrada escalonada, métricas reais via endpoints, manter CTAs por auth state
4. `awlq-app/src/features/landing/sections/MissionSection.tsx` — animação de entrada ao scroll nos cards
5. `awlq-app/src/features/landing/sections/FeaturesSection.tsx` — animação de entrada escalonada nos cards
6. `awlq-app/src/features/landing/sections/DemoVideosSection.tsx` — ajustes visuais menores no `.crt-frame` apenas
7. `awlq-app/src/features/landing/sections/CTASection.tsx` — animação de entrada ao scroll
8. `awlq-app/src/features/landing/landing.css` — tokens e animações adicionais
9. `awlq-app/package.json` — adicionar dependência `lenis`
10. `awlq-app/src/app/layout.tsx` ou criar `awlq-app/src/providers/LenisProvider.tsx` — inicializar Lenis global

### Novos arquivos a CRIAR:

1. `awlq-app/src/components/ui/scroll-reveal.tsx`
2. `awlq-app/src/components/ui/auto-hide-header.tsx`
3. `awlq-app/src/components/ui/real-stat.tsx`
4. Novos endpoints API: `awlq-app/src/app/api/metrics/total-xp/route.ts`, `awlq-app/src/app/api/metrics/total-users/route.ts`, `awlq-app/src/app/api/metrics/total-simulados/route.ts`

### NÃO alterar:

- **Footer** da `CTASection.tsx` (link GitHub + copyright "AWS QUEST © 2025")
- **Imagens de fundo existentes** — não substituir `/landing/cityscape-1.png`, `/backgrounds/px-city-1.png`, `/backgrounds/px-city-2.png`, `/backgrounds/px-city-3.png`, `/landing/ruins-1.png`
- **Os 3 vídeos do YouTube atuais** em `DemoVideosSection.tsx` — manter como estão
- **Modelo 3D via img2threejs** — fora de escopo (condicionado a imagem de referência do usuário)

## Definição de pronto (Critérios de Aceite)

- [ ] Lenis instalado e ativo globalmente no app (lerp: 0.1, smoothTouch: true, smoothWheel: true)
- [ ] Navbar com auto-hide (esconde scroll baixo, aparece scroll cima, transição suave)
- [ ] Hero com animação de entrada escalonada ao carregar
- [ ] Métricas reais exibidas no Hero (total de questões, usuários online, soma de XP, usuários cadastrados, simulados concluídos)
- [ ] MissionSection com animação de entrada ao scroll nos cards
- [ ] FeaturesSection com animação de entrada escalonada nos cards
- [ ] CTASection com animação de entrada ao scroll
- [ ] Footer inalterado
- [ ] Imagens de fundo inalteradas
- [ ] Vídeos do YouTube inalterados
- [ ] Build limpo: `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run test` passam

## Validação

Depois de implementar, rode no diretório `awlq-app/`:

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run test
```

Só considere a tarefa concluída se esses comandos passarem.

## Observações

- Não commite nem dê push. Deixe as mudanças no working tree.
- Não use flags de bypass total de sandbox/aprovação.
- Mantenha a estética pixel-art RPG (tokens `--pixel-*`, `PixelCard`, `PixelButton`)
- O conteúdo visível ao usuário deve ser em português (pt-BR)