"use client";

import type { CSSProperties } from "react";
import { Zap, Target, BarChart3 } from "lucide-react";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { useSectionReveal } from "@/features/landing/use-section-reveal";

type VarsStyle = CSSProperties & Record<`--${string}`, string | number>;

const VALUES = [
  {
    icon: Target,
    title: "Aprenda Fazendo, Não Decorando",
    description:
      "Cada sessão é um cenário real de exame AWS. Você pratica decisões, não memoriza respostas. Nosso sistema adapta os desafios ao seu nível — sempre na zona certa de aprendizagem.",
    tag: "Prática ativa",
  },
  {
    icon: Zap,
    title: "Motivação que Não Acaba",
    description:
      "XP, níveis, badges e um leaderboard ao vivo mudam o estado mental do estudo. Em vez de dread, você tem dopamina. Em vez de procrastinar, você abre mais uma rodada.",
    tag: "Gamificação",
  },
  {
    icon: BarChart3,
    title: "IA que Sabe Onde Você Erra",
    description:
      "Nosso sistema detecta automaticamente suas áreas fracas, gera questões direcionadas com IA e acompanha sua curva de acertos. Você ve progressão real — não sente que está estudando no escuro.",
    tag: "IA adaptativa",
  },
];

export function MissionSection() {
  const sectionRef = useSectionReveal<HTMLElement>();

  return (
    <section
      ref={sectionRef}
      className="landing-section landing-section-img relative overflow-hidden border-secondary-foreground section-enter"
      style={{ "--section-delay": "150ms" } as VarsStyle}
    >
      {/* Pixel art background */}
      <div
        className="landing-section-bg"
        style={{ backgroundImage: "url('/backgrounds/px-city-1.png')" }}
      />
      {/* Dark overlay for readability */}
      <div className="landing-section-overlay" />

      <div className="relative z-10 mx-auto max-w-5xl space-y-14">
        <div className="text-center">
          <div className="mb-3 inline-flex items-center gap-2 border border-[var(--landing-border-strong)] px-4 py-1.5 bg-black/30 backdrop-blur-sm inline-block">
            <Target size={14} className="text-[var(--landing-accent)]" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--landing-accent)]">
              {'// missão'}
            </span>
          </div>
          <h2 className="mb-4 font-mono text-3xl font-bold uppercase tracking-[.375em] md:text-4xl leading-[1.05] text-[var(--landing-text)]">
            Por que estudar aqui funciona?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--landing-muted)]">
            A maioria das plataformas te dá um dump de questões. Nós construímos
            um sistema que entende como você aprende — e te empurra para frente.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          {VALUES.map((item) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.title} delay={VALUES.indexOf(item) * 120}>
                <div
                  className="pixel-card-hover group relative space-y-4 border-2 p-7 card-hover-lift"
                  style={{
                    borderColor: "var(--landing-border)",
                    background: "var(--section-card-bg, rgba(10,14,26,0.82))",
                    backdropFilter: "blur(12px)",
                  }}
                >
                  <div className="pixel-corner pixel-corner-tl" />
                  <div className="pixel-corner pixel-corner-tr" />
                  <div className="pixel-corner pixel-corner-bl" />
                  <div className="pixel-corner pixel-corner-br" />

                  <div className="flex items-start justify-between mb-2">
                    <div
                      className="flex h-12 w-12 items-center justify-center border-2 rounded-sm"
                      style={{
                        borderColor: "var(--landing-accent-2)",
                        color: "var(--landing-accent-2)",
                        background: "rgba(249, 115, 22, 0.1)",
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <span
                      className="font-mono text-[9px] uppercase tracking-widest opacity-70"
                      style={{ color: "var(--landing-accent-2)" }}
                    >
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="mb-2 font-mono text-lg font-bold uppercase leading-snug text-[var(--landing-text)] md:text-xl">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--landing-muted)]">
                    {item.description}
                  </p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Social proof bar */}
        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-8 border border-[var(--landing-border)] py-7 px-8 rounded-sm"
          style={{ background: "var(--section-card-bg, rgba(10,14,26,0.7))", backdropFilter: "blur(8px)" }}
        >
          {[
            { value: "Gratuito", label: "Para começar" },
            { value: "AWS", label: "Foco exclusivo" },
            { value: "IA", label: "Gerando questões" },
          ].map((item) => (
            <div key={item.label} className="flex flex-col items-center gap-1">
              <span
                className="font-mono text-lg font-bold animate-pulse"
                style={{ color: "var(--landing-accent-2)" }}
              >
                {item.value}
              </span>
              <span className="font-mono text-[9px] uppercase text-[var(--landing-text-dim)]">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
