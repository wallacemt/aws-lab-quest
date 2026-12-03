"use client";

import type { CSSProperties } from "react";
import { FlaskConical, BookOpen, ClipboardList, RotateCcw, Sword, Trophy } from "lucide-react";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { useSectionReveal } from "@/features/landing/use-section-reveal";

type VarsStyle = CSSProperties & Record<`--${string}`, string | number>;

const FEATURES = [
  {
    icon: FlaskConical,
    title: "Lab Quest",
    description:
      "Missões práticas por serviço AWS. Cada desafio simula decisões reais de arquitetura — você não responde questões, você resolve problemas.",
    highlight: false,
  },
  {
    icon: BookOpen,
    title: "Knowledge Check",
    description:
      "Sessões rápidas por tópico para revisar um conceito específico antes do exame. 10 questões, feedback imediato, sem rodeios.",
    highlight: false,
  },
  {
    icon: ClipboardList,
    title: "Simulado Completo",
    description:
      "Prova com cronômetro, distribuição por dificuldade e scoring detalhado. Exatamente como será na certificação real.",
    highlight: true,
  },
  {
    icon: RotateCcw,
    title: "Revisão com IA",
    description:
      "O sistema detecta onde você erra, gera questões novas direcionadas e garante que suas lacunas virem pontos fortes.",
    highlight: false,
  },
  {
    icon: Sword,
    title: "Jornada do Herói",
    description:
      "Narrativa progressiva: cada stage é um serviço AWS com missões próprias. Você avança no mapa — e no domínio da nuvem.",
    highlight: false,
  },
  {
    icon: Trophy,
    title: "Leaderboard Live",
    description:
      "Ranking em tempo real. XP, conquistas e badges de nível publicados ao vivo. Competição saudável que sustenta o hábito.",
    highlight: false,
  },
];

export function FeaturesSection() {
  const sectionRef = useSectionReveal<HTMLElement>();

  return (
    <section
      ref={sectionRef}
      className="landing-section landing-section-img relative overflow-hidden border-t-4 border-b-4 border-primary section-enter"
      style={{ "--section-delay": "300ms" } as VarsStyle}
    >
      {/* Pixel art background */}
      <div
        className="landing-section-bg"
        style={{ backgroundImage: "url('/backgrounds/px-city-2.png')" }}
      />
      {/* Dark overlay */}
      <div className="landing-section-overlay" style={{ background: "rgba(8,12,24,0.82)" }} />

      <div className="relative z-10 mx-auto max-w-5xl space-y-14">
        <div className="text-center">
          <div className="mb-3 inline-flex items-center gap-2 border border-[var(--landing-border-strong)] px-4 py-1.5 bg-black/30 backdrop-blur-sm inline-block">
            <ClipboardList size={14} className="text-[var(--landing-accent)]" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--landing-accent)]">
              {'// modos de estudo'}
            </span>
          </div>
          <h2 className="mb-4 font-mono text-3xl font-bold uppercase tracking-[.375em] md:text-4xl leading-[1.05] text-[var(--landing-text)]">
            6 formas de chegar lá
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[var(--landing-muted)]">
            Do warmup rápido ao simulado completo — cada modo foi desenhado para
            um momento específico da sua preparação.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <ScrollReveal key={feature.title} delay={FEATURES.indexOf(feature) * 90}>
                <div
                  className="pixel-card-hover group relative space-y-3 border-2 p-5 card-hover-lift"
                  style={{
                    borderColor: feature.highlight
                      ? "rgba(249,115,22,0.5)"
                      : "var(--landing-border)",
                    background: feature.highlight
                      ? "rgba(249,115,22,0.08)"
                      : "var(--section-card-bg, rgba(10,14,26,0.82))",
                    backdropFilter: "blur(12px)",
                    boxShadow: feature.highlight
                      ? "0 0 24px rgba(249,115,22,0.15)"
                      : "none",
                  }}
                >
                  <div className="pixel-corner pixel-corner-tl" />
                  <div className="pixel-corner pixel-corner-tr" />
                  <div className="pixel-corner pixel-corner-bl" />
                  <div className="pixel-corner pixel-corner-br" />

                  {feature.highlight && (
                    <div
                      className="absolute right-3 top-1 font-mono text-[8px] uppercase tracking-widest px-2 py-0.5 border"
                      style={{
                        borderColor: "var(--landing-accent-2)",
                        color: "var(--landing-accent-2)",
                        background: "rgba(249, 115, 22, 0.1)",
                      }}
                    >
                      Popular
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center border rounded-sm"
                      style={{
                        borderColor: "var(--landing-accent-2)",
                        color: "var(--landing-accent-2)",
                        background: "rgba(249, 115, 22, 0.1)",
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <h3 className="font-mono text-xs font-bold uppercase text-[var(--landing-text)] md:text-sm">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--landing-muted)] md:text-sm">
                    {feature.description}
                  </p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
