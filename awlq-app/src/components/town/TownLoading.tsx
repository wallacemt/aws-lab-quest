"use client";

import { useEffect, useRef, useState, type AnimationEvent, type CSSProperties } from "react";
import "./town.css";
import "./loading.css";

// Mesmos relógios da landing (awlq-landing/src/loading/timing.ts), em ms.
const MIN_SHOW = 1400;
const HOLD_AFTER = 700;
const CHEER_FOR = 500;
const SLOW_AFTER = 2500;
const STATUS_EVERY = 1600;
const DECODE_CAP = 1500;
// Encerra a onda mesmo que o navegador não dispare animationend.
const WAVE_CAP = 4000;

const TRAM = "/town/loading/nimbo-tram.webp";
const WAVE_LAYERS = ["back", "mid", "front"] as const;
const WAVE_ART = [...WAVE_LAYERS.map((layer) => `cloud-wave-${layer}`), "cloud-puffs"];
const STATUSES = ["Subindo pelas nuvens…", "Passando pelo portão…", "Quase na sua rua…"];

const PUFFS = [
  { x: 7, size: 230, cell: 0, lag: 0, returns: true },
  { x: 25, size: 150, cell: 2, lag: 0.12, returns: false },
  { x: 43, size: 270, cell: 1, lag: 0.04, returns: true },
  { x: 60, size: 170, cell: 3, lag: 0.18, returns: false },
  { x: 77, size: 240, cell: 0, lag: 0.08, returns: true },
  { x: 93, size: 140, cell: 2, lag: 0.22, returns: false },
  { x: 34, size: 190, cell: 3, lag: 0.3, returns: false },
];

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function decode(name: string) {
  const image = new Image();
  image.src = `/town/loading/${name}.webp`;
  return Promise.race([
    image.decode().catch(() => undefined),
    new Promise((done) => setTimeout(done, DECODE_CAP)),
  ]);
}

type Phase = "loading" | "wave" | "revealed" | "done";

/**
 * Cobre o app enquanto `active`. Na primeira liberação a onda de nuvens revela a tela;
 * nas seguintes, a cobertura só aparece e some, para não atrasar quem já está usando o app.
 */
export default function TownLoading({ active }: { active: boolean }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const mountedAt = useRef(0);

  useEffect(() => {
    if (!mountedAt.current) mountedAt.current = performance.now();
    if (active || phase !== "loading") return;

    let timer = 0;
    let alive = true;
    const scale = reducedMotion() ? 0.5 : 1;
    const due = Math.max(
      mountedAt.current + MIN_SHOW * scale,
      performance.now() + (HOLD_AFTER + CHEER_FOR) * scale,
    );
    void Promise.all(WAVE_ART.map(decode)).then(() => {
      if (!alive) return;
      timer = window.setTimeout(() => setPhase("wave"), Math.max(0, due - performance.now()));
    });
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [active, phase]);

  useEffect(() => {
    if (phase !== "wave") return;
    const timer = window.setTimeout(() => setPhase("done"), WAVE_CAP);
    return () => window.clearTimeout(timer);
  }, [phase]);

  function handleAnimationEnd({ animationName, target }: AnimationEvent<HTMLDivElement>) {
    if (phase === "loading") return;
    if (animationName === "loader-fade") setPhase("done");
    if (!(target as HTMLElement).classList.contains("loader-wave-back")) return;
    // O banco de trás é o último a cobrir a tela e o último a sair.
    if (animationName === "loader-rise") setPhase("revealed");
    if (animationName === "loader-sink") setPhase("done");
  }

  if (phase === "done" && !active) return null;

  return (
    <div
      className="town loader"
      data-phase={active ? "loading" : phase}
      aria-busy={active || phase === "loading"}
      onAnimationEnd={handleAnimationEnd}
    >
      <LoadingScreen settled={!active} />
      {!active && (phase === "wave" || phase === "revealed") && (
        <div className="loader-wave" aria-hidden="true">
          {WAVE_LAYERS.map((layer) => (
            <div key={layer} className={`loader-wave-layer loader-wave-${layer}`} />
          ))}
          {PUFFS.map(({ x, size, cell, lag, returns }) => (
            <span
              key={x}
              className="loader-puff"
              data-returns={returns}
              style={
                {
                  left: `${x}%`,
                  backgroundPosition: `${(cell / 3) * 100}% 0`,
                  "--size": `${size}px`,
                  "--lag": `${lag}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function LoadingScreen({ settled }: { settled: boolean }) {
  const [step, setStep] = useState(0);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (settled) return;
    const status = window.setInterval(
      () => setStep((value) => Math.min(value + 1, STATUSES.length - 1)),
      STATUS_EVERY,
    );
    const delay = window.setTimeout(() => setSlow(true), SLOW_AFTER);
    return () => {
      window.clearInterval(status);
      window.clearTimeout(delay);
    };
  }, [settled]);

  const status = settled ? "Chegamos!" : STATUSES[step];

  return (
    <div className="loader-screen">
      <div className="loader-stage">
        {/* eslint-disable-next-line @next/next/no-img-element -- precisa pintar antes do JS */}
        <img
          className="loader-tram"
          data-state={settled ? "ready" : slow ? "slow" : "idle"}
          src={TRAM}
          alt=""
          width={420}
          height={383}
          fetchPriority="high"
        />
        <span className="loader-shadow" aria-hidden="true" />
        <p className="loader-tag">Cloud Town</p>
        <div
          className="loader-line"
          role="progressbar"
          aria-label="Carregando o app"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={settled ? 100 : undefined}
        >
          <span className={settled ? undefined : "is-indeterminate"} />
        </div>
        <p className="loader-status" role="status">
          <span key={status}>{status}</span>
        </p>
      </div>
    </div>
  );
}

/** Versão pequena, para esperas dentro de uma tela já aberta. */
export function TownLoadingIcon() {
  return (
    <div className="mb-4 flex flex-col items-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- arte decorativa já otimizada */}
      <img src={TRAM} alt="" width={112} height={102} className="animate-bounce-slow" />
    </div>
  );
}
