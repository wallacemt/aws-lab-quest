"use client";

import { useEffect, useState } from "react";

const MESSAGES = [
  "CARREGANDO CARTUCHO...",
  "SINCRONIZANDO SAVE...",
  "ABRINDO O MUNDO...",
  "CONECTANDO AO SERVIDOR...",
] as const;

type Phase = "loading" | "exiting" | "done";

type BootGateProps = {
  children: React.ReactNode;
  endpoints?: string[];
  minDurationMs?: number;
};

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function BootGate({ children, endpoints = [], minDurationMs = 900 }: BootGateProps) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const startedAt = performance.now();

    const messageTimer = window.setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 900);

    const run = async () => {
      // Progresso real: fração de endpoints que responderam com sucesso
      if (endpoints.length > 0) {
        const results = await Promise.allSettled(
          endpoints.map((url) =>
            fetch(url, { signal: AbortSignal.timeout(4000) }).then((res) => (res.ok ? res.json() : null))
          )
        );
        if (cancelled) return;
        const settled = results.filter((r) => r.status === "fulfilled" && r.value !== null).length;
        setProgress(Math.min(92, Math.round((settled / endpoints.length) * 92)));
      }

      // Tempo mínimo para não dar sensação de "flash" em conexões rápidas
      const elapsed = performance.now() - startedAt;
      await sleep(Math.max(0, minDurationMs - elapsed));
      if (cancelled) return;
      setProgress(100);
      await sleep(260);
      if (cancelled) return;
      setPhase("exiting");
      await sleep(520);
      if (!cancelled) setPhase("done");
    };

    void run();

    return () => {
      cancelled = true;
      window.clearInterval(messageTimer);
    };
    // endpoints é uma lista de strings estável pelo call-site; sem re-runs desnecessários
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const gateVisible = phase !== "done";

  return (
    <>
      {gateVisible && (
        <div
          className={`boot-gate fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 bg-[var(--landing-bg)] px-6 transition-[opacity,transform] duration-500 ease-out ${
            phase === "exiting" ? "boot-gate--exit pointer-events-none" : ""
          }`}
          aria-hidden={phase === "exiting"}
        >
          {/* Scanlines sutil */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.35)_50%)] bg-[length:100%_4px] opacity-20" />

          <div className="relative flex flex-col items-center gap-5">
            {/* Logo pixel */}
            <div className="font-mono text-2xl font-bold tracking-[.375em] text-[var(--landing-accent-2)]">
              AWLS<span className="text-[var(--landing-accent)]">Q</span>
            </div>

            {/* Texto rotativo */}
            <p className="font-mono text-[10px] uppercase tracking-widest text-white/70">
              {MESSAGES[messageIndex]}
              <span className="ml-1 inline-block h-3 w-2 translate-y-[1px] animate-pulse bg-[var(--landing-accent-2)]" />
            </p>

            {/* Barra em blocos (10) — progresso real dos endpoints */}
            <div
              className="flex h-4 w-56 gap-1 p-1 border-2 border-[var(--landing-border)] bg-[var(--landing-surface)]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label="Carregando a página"
            >
              {Array.from({ length: 10 }).map((_, i) => {
                const filled = progress >= (i + 1) * 10;
                return (
                  <div
                    key={i}
                    className={`flex-1 transition-all duration-300 ${
                      filled
                        ? "scale-100 bg-[var(--landing-accent-2)] opacity-100"
                        : "scale-90 bg-white/10 opacity-20"
                    }`}
                  />
                );
              })}
            </div>

            <span className="font-mono text-[10px] tabular-nums text-[var(--landing-text-dim)]">{progress}%</span>
          </div>
        </div>
      )}

      {/* Conteúdo monta imediatamente (evita flash de conteúdo atrasado);
          durante o boot ele fica invisível por cima do overlay */}
      <div className={phase === "loading" ? "invisible" : undefined} aria-busy={phase === "loading"}>
        {children}
      </div>
    </>
  );
}
