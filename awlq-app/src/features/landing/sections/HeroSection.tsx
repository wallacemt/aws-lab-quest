"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { RealStat } from "@/components/ui/real-stat";
import HalftoneNebula from "@/components/ui/halftone-nebula";

type Props = {
  authenticated: boolean;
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

  // Nebula pixel-art como camada de atmosfera: escala de cinza + tons crimson,
  // sem planeta (foco no texto/CTA), pointer desativado para não bloquear os links.
  const NEBULA_PARAMS = {
    pixel: 6,
    dotMin: 0.1,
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

  return (
    <section className="hero-bg scanlines">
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
        className="absolute inset-0 z-1 opacity-70"
      />

      <div className="hero-content flex min-h-screen flex-col items-center justify-center px-4 text-center hero-enter">
        {/* Cloud floating wrapper */}
        <div className="hero-cloud-wrapper">
          {/* Smoke puffs (reduzidos para não poluir com a nebula) */}
          <div className="smoke-puff smoke-1" />
          <div className="smoke-puff smoke-2" />
          <div className="smoke-puff smoke-3" />
          <div className="smoke-puff smoke-4" />

          {/* Cloud card */}
          <div className="hero-cloud">
            {/* Online badge */}
            {onlineCount != null && onlineCount > 1 && (
              <div className="mb-5 flex items-center justify-center gap-2">
                <div className="online-dot" />
                <span className="font-mono text-[10px] uppercase tracking-widest text-green-400">
                  {onlineCount} estudantes online agora
                </span>
              </div>
            )}

            {/* Badge */}
            <div
              className="mb-6 inline-flex items-center gap-2 border px-3 py-1.5"
              style={{ borderColor: "var(--pixel-primary,#f97316)", color: "var(--pixel-primary,#f97316)" }}
            >
              <span className="font-mono text-[10px] uppercase tracking-widest">Plataforma de Estudos AWS</span>
            </div>

            {/* Title */}
            <h1
              className="mb-4 font-mono text-4xl font-bold uppercase leading-tight tracking-wider md:text-6xl "
              style={{ color: "var(--pixel-primary,#f97316)" }}
            >
              AWS QUEST
            </h1>

            {/* Subtitle */}
            <p className="mb-8 max-w-xl text-base leading-relaxed text-white/80 md:text-lg pixel-cursor">
              Estude para certificacoes AWS de forma gamificada. XP real. Skills reais. Evolucao constante.
            </p>

            {/* CTA buttons */}
            <div className="flex flex-wrap items-center justify-center gap-4">
              {authenticated ? (
                <>
                  <Link
                    href="/home"
                    className="border-2 px-6 py-3 font-mono text-sm uppercase font-bold transition-all hover:opacity-90 pointer-events-auto"
                    style={{
                      borderColor: "var(--pixel-primary,#f97316)",
                      background: "var(--pixel-primary,#f97316)",
                      color: "#000",
                    }}
                  >
                    Ir para o App
                  </Link>
                  <Link
                    href="/profile"
                    className="border-2 border-white/40 px-6 py-3 font-mono text-sm uppercase text-white/80 hover:border-white transition-all pointer-events-auto"
                  >
                    Meu Perfil
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="border-2 px-6 py-3 font-mono text-sm uppercase font-bold transition-all hover:opacity-90 pointer-events-auto"
                    style={{
                      borderColor: "var(--pixel-primary,#f97316)",
                      background: "var(--pixel-primary,#f97316)",
                      color: "#000",
                    }}
                  >
                    Entrar na Quest
                  </Link>
                  <Link
                    href="/login"
                    className="border-2 border-white/40 px-6 py-3 font-mono text-sm uppercase text-white/80 hover:border-white transition-all pointer-events-auto"
                  >
                    Ja tenho conta
                  </Link>
                </>
              )}
            </div>

            {/* Stats row */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-8 border-t border-white/10 pt-8">
              <RealStat endpoint="/api/metrics/total-questions" label="Questões" suffix="+" />
              <div className="flex flex-col items-center">
                <span
                  className="font-mono text-2xl font-bold tabular-nums"
                  style={{ color: "var(--pixel-primary,#f97316)" }}
                >
                  6
                </span>
                <span className="font-mono text-[10px] uppercase text-white/60">Modos</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-1.5">
                  <div className="online-dot" style={{ width: 7, height: 7 }} />
                  <span className="font-mono text-2xl font-bold" style={{ color: "var(--pixel-primary,#f97316)" }}>
                    Live
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase text-white/60">Leaderboard</span>
              </div>
              <RealStat endpoint="/api/metrics/total-xp" label="XP conquistado" />
              <RealStat endpoint="/api/metrics/total-users" label="Estudantes" />
              <RealStat endpoint="/api/metrics/total-simulados" label="Simulados concluídos" />
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-auto">
          <ChevronDown className="bounce-arrow text-white/40" size={28} />
        </div>
      </div>
    </section>
  );
}
