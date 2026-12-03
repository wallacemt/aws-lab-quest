"use client";

import Link from "next/link";
import { ChevronDown, Zap, BarChart2, Flame } from "lucide-react";
import { useEffect, useState } from "react";
import { RealStat } from "@/components/ui/real-stat";
import HalftoneNebula from "@/components/ui/halftone-nebula";

type Props = {
  authenticated: boolean;
};

// Parâmetros da nebula ajustados para hero imersivo: menos densa,
// tons crimson/laranja que casam com --pixel-primary, sem planeta.
const NEBULA_PARAMS = {
  pixel: 6,
  dotMin: 0.08,
  dotMax: 0.5,
  levels: 6,
  scale: 1.6,
  warp: 1.4,
  drift: 0.03,
  density: 0.45,
  threshold: 0.56,
  softness: 0.45,
  band: 0.4,
  bandAngle: 1.05,
  bandOffset: 0.4,
  bandWidth: 0.34,
  haze: 0.65,
  stars: 1,
  twinkle: 1.4,
  starDrift: 1.1,
  sparkles: 7,
  seed: 11,
  spikeWidth: 1,
  planet: false,
  parallax: 0.8,
  lens: 0.45,
  lensRadius: 160,
  lensPush: 0.25,
  rippleSpeed: 400,
  speed: 0.9,
  vignette: 0.35,
  grain: 0.025,
  voidColor: "#050309",
  hazeColor: "#161a38",
  duskColor: "#3b1646",
  wineColor: "#5c0d31",
  crimsonColor: "#c01245",
  hotColor: "#ff1f5a",
  starColor: "#f6e2e8",
};

export function HeroSection({ authenticated }: Props) {
  const [onlineCount, setOnlineCount] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/online/count")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.onlineCount != null) setOnlineCount(data.onlineCount);
      })
      .catch(() => {});
  }, []);

  return (
    <section className="hero-bg scanlines relative overflow-hidden">
      {/* Blurred background image — mantido conforme requisito (não substituir) */}
      <div
        className="hero-bg-image"
        style={{ backgroundImage: "url('/landing/cityscape-1.png')" }}
      />

      {/* Halftone Nebula — atmosfera pixel-art por cima da cidade, abaixo do conteúdo */}
      <HalftoneNebula
        height="100%"
        preset="crimson"
        params={NEBULA_PARAMS}
        interactive={false}
        touch="scroll"
        maxDpr={2}
        className="absolute inset-0 z-1 opacity-60"
      />

      {/* Hero grade: camada de conteúdo sobreposta à névoa */}
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 text-center hero-enter">
        {/* Badge superior — entrada escalonada (estilo quadplex) */}
        <div
          className="fade-in-up mb-8 inline-flex items-center gap-2 border border-[var(--landing-border)] px-4 py-1.5 rounded-full bg-black/30 backdrop-blur-sm"
          style={{ animationDelay: "100ms" }}
        >
          <Flame size={14} className="text-[#ff1f5a] animate-pulse" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--landing-muted)]">
            sector 07 / crimson drift
          </span>
        </div>

        {/* Cloud floating wrapper */}
        <div className="hero-cloud-wrapper relative">
          {/* Smoke puffs (reduzidos para não poluir com a nebula) */}
          <div className="smoke-puff smoke-1" />
          <div className="smoke-puff smoke-2" />
          <div className="smoke-puff smoke-3" />
          <div className="smoke-puff smoke-4" />

          {/* Cloud card */}
          <div className="hero-cloud relative fade-in-up" style={{ animationDelay: "220ms" }}>
            {/* Online badge */}
            {onlineCount != null && onlineCount > 1 && (
              <div className="mb-6 flex items-center justify-center gap-2">
                <div className="online-dot" />
                <span className="font-mono text-[10px] uppercase tracking-widest text-green-400">
                  {onlineCount} estudantes online agora
                </span>
              </div>
            )}

            {/* Badge plataforma */}
            <div className="mb-7 inline-flex items-center gap-2 border border-[#f97316]/40 px-4 py-2 bg-black/30 backdrop-blur-sm">
              <Zap size={14} className="text-[#ff1f5a]" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#ff1f5a]">
                Plataforma de Estudos AWS
              </span>
            </div>

            {/* Título grande, estilo display, tracking amplo */}
            <h1
              className="fade-in-up mb-6 font-mono text-5xl font-bold uppercase leading-[1.05] tracking-[.375em] text-[var(--landing-text)] md:text-7xl"
              style={{ animationDelay: "320ms" }}
            >
              AWS QUEST
            </h1>

            {/* Subtitle */}
            <p
              className="fade-in-up mb-10 max-w-xl text-base leading-relaxed text-[var(--landing-muted)] md:text-lg"
              style={{ animationDelay: "420ms" }}
            >
              Estude para certificações AWS de forma gamificada. XP real. Skills
              reais. Evolução constante.
            </p>

            {/* CTA buttons */}
            <div
              className="fade-in-up flex flex-wrap items-center justify-center gap-4 mb-12"
              style={{ animationDelay: "520ms" }}
            >
              {authenticated ? (
                <>
                  <Link
                    href="/home"
                    className="border-2 border-[#f97316] bg-[#f97316] px-7 py-3 font-mono text-sm uppercase font-bold text-black transition-all hover:opacity-90 hover:-translate-y-1 pointer-events-auto"
                  >
                    Ir para o App
                  </Link>
                  <Link
                    href="/profile"
                    className="border-2 border-[var(--landing-border-strong)] px-7 py-3 font-mono text-sm uppercase text-[var(--landing-muted)] hover:border-[var(--landing-text)] hover:bg-white/10 transition-all pointer-events-auto"
                  >
                    Meu Perfil
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="border-2 border-[#f97316] bg-[#f97316] px-7 py-3 font-mono text-sm uppercase font-bold text-black transition-all hover:opacity-90 hover:-translate-y-1 pointer-events-auto"
                  >
                    Entrar na Quest
                  </Link>
                  <Link
                    href="/login"
                    className="border-2 border-[var(--landing-border-strong)] px-7 py-3 font-mono text-sm uppercase text-[var(--landing-muted)] hover:border-[var(--landing-text)] hover:bg-white/10 transition-all pointer-events-auto"
                  >
                    Já tenho conta
                  </Link>
                </>
              )}
            </div>

            {/* Stats row — métricas reais com labels maior */}
            <div
              className="fade-in-up mt-6 flex flex-wrap items-center justify-center gap-10 border-t border-white/10 pt-10"
              style={{ animationDelay: "620ms" }}
            >
              <RealStat endpoint="/api/metrics/total-questions" label="Questões" suffix="+" />
              <div className="flex flex-col items-center">
                <BarChart2 size={20} className="mb-2 text-[#ff1f5a]" />
                <span className="font-mono text-2xl font-bold tabular-nums text-[#ff1f5a]">
                  6
                </span>
                <span className="font-mono text-[10px] uppercase text-[var(--landing-text-dim)]">Modos</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-1.5">
                  <div className="online-dot" style={{ width: 7, height: 7 }} />
                  <span className="font-mono text-2xl font-bold text-[#ff1f5a]">
                    Live
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase text-[var(--landing-text-dim)]">Leaderboard</span>
              </div>
              <RealStat endpoint="/api/metrics/total-xp" label="XP conquistado" />
              <RealStat endpoint="/api/metrics/total-users" label="Estudantes" />
              <RealStat endpoint="/api/metrics/total-simulados" label="Simulados concluídos" />
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div
          className="fade-in-up absolute bottom-10 left-1/2 -translate-x-1/2 pointer-events-auto flex flex-col items-center gap-2"
          style={{ animationDelay: "760ms" }}
        >
          <ChevronDown className="bounce-arrow text-[var(--landing-text-dim)]" size={32} />
          <span className="font-mono text-[9px] uppercase text-[var(--landing-text-dim)]">role para começar</span>
        </div>
      </div>
    </section>
  );
}
