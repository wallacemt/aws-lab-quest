import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { actEase } from "../acts/shared/actEase";
import { WAVE_LAYERS, waveSrc } from "../loading/timing";
import { gsap, reducedMotion } from "../smooth-scroll";

export const LOADER_PHASES = ["loading", "revealed", "covered", "uncovering", "done"] as const;
export type LoaderPhase = (typeof LOADER_PHASES)[number];

// Tabela fixa (sem Math.random): posição X em %, tamanho em px, célula do spritesheet, atraso em s.
const puffs = [
  { x: 7, size: 230, cell: 0, lag: 0, back: true },
  { x: 25, size: 150, cell: 2, lag: 0.12, back: false },
  { x: 43, size: 270, cell: 1, lag: 0.04, back: true },
  { x: 60, size: 170, cell: 3, lag: 0.18, back: false },
  { x: 77, size: 240, cell: 0, lag: 0.08, back: true },
  { x: 93, size: 140, cell: 2, lag: 0.22, back: false },
  { x: 34, size: 190, cell: 3, lag: 0.3, back: false },
] as const;

/**
 * Onda de nuvens: três bancos sobem escalonados e cobrem a tela; no cobrimento a landing já está
 * visível por baixo; os bancos descem em ordem inversa revelando o app.
 */
export function LoadingWave({
  play,
  onPhase,
}: {
  play: boolean;
  onPhase: (phase: LoaderPhase) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const report = useRef(onPhase);
  useLayoutEffect(() => {
    report.current = onPhase;
  });

  useLayoutEffect(() => {
    const node = root.current;
    const overlay = node?.closest<HTMLElement>(".loader");
    if (!play || !node || !overlay) return;
    const phase = (next: LoaderPhase) => report.current(next);

    if (reducedMotion()) {
      phase("revealed");
      const fade = gsap.to(overlay.querySelector(".loader-screen"), {
        opacity: 0,
        duration: 0.25,
        ease: "none",
        onComplete: () => {
          phase("covered");
          phase("uncovering");
          phase("done");
        },
      });
      return () => {
        fade.kill();
      };
    }

    const ease = actEase(node);
    const ctx = gsap.context(() => {
      const [back, mid, front] = WAVE_LAYERS.map(
        (layer) => node.querySelector(`.loader-wave-${layer}`)!,
      );
      const timeline = gsap.timeline({ defaults: { ease }, onComplete: () => phase("done") });
      timeline
        .set(node, { visibility: "visible" })
        .set([back, mid, front], { willChange: "transform" })
        .fromTo(back, { yPercent: 100 }, { yPercent: 0, duration: 1.3 }, 0)
        .fromTo(mid, { yPercent: 100 }, { yPercent: 0, duration: 1.1 }, 0.1)
        .fromTo(front, { yPercent: 100 }, { yPercent: 0, duration: 0.95 }, 0.22)
        // Vento: cada banco deriva para um lado (o PNG repete, então nunca aparece emenda).
        .fromTo(back, { xPercent: 0 }, { xPercent: -3, duration: 2.9, ease: "none" }, 0)
        .fromTo(mid, { xPercent: 0 }, { xPercent: 4, duration: 2.9, ease: "none" }, 0)
        .fromTo(front, { xPercent: 0 }, { xPercent: -6, duration: 2.9, ease: "none" }, 0);

      node.querySelectorAll<HTMLElement>(".loader-puff").forEach((puff, index) => {
        const { size, lag, back: returns } = puffs[index];
        // Sobem mais rápido que os bancos (parallax) e saem por cima.
        timeline.fromTo(
          puff,
          { y: () => innerHeight + size, opacity: 0 },
          { y: () => -size * 1.4, opacity: 1, duration: 0.8, ease },
          0.1 + lag,
        );
        if (returns)
          timeline.fromTo(
            puff,
            { y: () => -size * 1.4 },
            { y: () => innerHeight + size, duration: 1.15, immediateRender: false },
            1.55 + lag,
          );
      });

      timeline
        .call(() => phase("revealed"), [], 1.32)
        .call(() => phase("covered"), [], 1.34)
        // A coreografia do hero começa ainda coberta: a rua já está montada quando a onda desce
        // e os textos (atraso próprio de ~0,5 s) entram com o céu já limpo.
        .call(() => phase("uncovering"), [], 1.36)
        .set(overlay, { pointerEvents: "none" }, 1.5)
        .to(front, { yPercent: 100, duration: 1.1 }, 1.5)
        .to(mid, { yPercent: 100, duration: 1.1 }, 1.62)
        .to(back, { yPercent: 100, duration: 1.1 }, 1.74)
        .set([back, mid, front], { willChange: "auto" });
    }, node);
    return () => ctx.revert();
  }, [play]);

  return (
    <div ref={root} className="loader-wave" aria-hidden="true">
      {WAVE_LAYERS.map((layer) => (
        <div
          key={layer}
          className={`loader-wave-layer loader-wave-${layer}`}
          style={{ backgroundImage: `url("${waveSrc(`cloud-wave-${layer}`)}")` }}
        />
      ))}
      {puffs.map(({ x, size, cell }, index) => (
        <span
          key={index}
          className="loader-puff"
          style={
            {
              left: `${x}%`,
              width: size,
              height: size,
              marginLeft: -size / 2,
              backgroundPosition: `${(cell / 3) * 100}% 0`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
