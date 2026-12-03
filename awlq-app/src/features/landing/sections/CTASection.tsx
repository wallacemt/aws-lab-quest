"use client";

import type { CSSProperties } from "react";
import { GitBranch, Rocket } from "lucide-react";
import Link from "next/link";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { useSectionReveal } from "@/features/landing/use-section-reveal";

type VarsStyle = CSSProperties & Record<`--${string}`, string | number>;

type Props = {
  authenticated: boolean;
};

export function CTASection({ authenticated }: Props) {
  const sectionRef = useSectionReveal<HTMLElement>();

  return (
    <section
      ref={sectionRef}
      className="landing-section relative overflow-hidden section-enter"
      style={{
        "--section-delay": "450ms",
        backgroundImage: "url('/landing/ruins-1.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      } as VarsStyle}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/75" />

      <ScrollReveal className="relative z-10 mx-auto max-w-2xl space-y-10 text-center">
        <div className="mb-2 inline-flex items-center gap-2 border border-[#f97316]/40 px-5 py-2 bg-black/30 backdrop-blur-sm inline-block rounded-full">
          <Rocket size={14} className="text-[#ff1f5a]" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#ff1f5a]">
            {'// sua certificação aws espera'}
          </span>
        </div>

        <h2 className="mb-4 font-mono text-3xl font-bold uppercase tracking-[.375em] md:text-4xl leading-[1.05] text-[var(--landing-text)]">
          Pronto para começar?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--landing-muted)] md:text-base">
          Junte-se a quem já está estudando de forma inteligente.
          Crie sua conta gratuitamente e comece hoje.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          {authenticated ? (
            <Link
              href="/home"
              className="border-2 border-[#f97316] bg-[#f97316] px-9 py-3 font-mono text-sm uppercase font-bold text-black cta-press transition-all hover:opacity-90 hover:-translate-y-1 pointer-events-auto"
            >
              Continuar estudando
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="border-2 border-[#f97316] bg-[#f97316] px-9 py-3 font-mono text-sm uppercase font-bold text-black cta-press transition-all hover:opacity-90 hover:-translate-y-1 pointer-events-auto"
              >
                Criar conta grátis
              </Link>
              <Link
                href="/login"
                className="border-2 border-[var(--landing-border-strong)] px-9 py-3 font-mono text-sm uppercase text-[var(--landing-text)] hover:border-white hover:bg-white/10 transition-all pointer-events-auto"
              >
                Entrar
              </Link>
            </>
          )}
        </div>

        {/* Footer credits — mantido intacto */}
        <div className="mt-12 flex items-center justify-center gap-4 border-t border-[var(--landing-border)] pt-8">
          <a
            href="https://github.com/wallacemt/aws-lab-quest"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 font-mono text-[10px] uppercase text-white/40 hover:text-white/70 transition-colors"
          >
            <GitBranch size={14} />
            GitHub
          </a>
          <span className="text-white/20">·</span>
          <span className="font-mono text-[10px] text-white/40">
            AWS QUEST © 2025
          </span>
        </div>
      </ScrollReveal>
    </section>
  );
}
