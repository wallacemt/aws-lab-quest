import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { gsap, ScrollTrigger } from "../../smooth-scroll";
import { actEase } from "./actEase";

const hours = {
  dawn: "var(--scene-bridge-top)",
  day: "var(--scene-bridge-bottom)",
  golden: "var(--scene-golden)",
  dusk: "var(--scene-dusk)",
  night: "var(--night)",
} as const;
const blends = ["dawn-day", "day-golden", "golden-dusk", "dusk-night"] as const;
type Blend = (typeof blends)[number];
const dust = [
  [8, 46, 2, 10, -4],
  [16, 63, 3, 13, -8],
  [27, 33, 2, 12, -2],
  [38, 58, 2, 11, -7],
  [45, 43, 3, 14, -4],
  [53, 67, 2, 9, -6],
  [61, 36, 3, 12, -8],
  [72, 54, 2, 10, -1],
  [83, 41, 2, 13, -6],
  [93, 59, 3, 11, -3],
];

function hourColor(color: string) {
  return Object.hasOwn(hours, color) ? hours[color as keyof typeof hours] : color;
}

export function TimeBridge({ from, to, blend }: { from: string; to: string; blend?: Blend }) {
  const bridge = useRef<HTMLDivElement>(null);
  const texture = blend ?? blends.find((item) => item === `${from}-${to}`);

  useLayoutEffect(() => {
    const node = bridge.current;
    if (!node) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const near = node.querySelector(".act-bridge-near");
      const mid = node.querySelector(".act-bridge-mid");
      const haze = node.querySelector(".act-bridge-haze");
      const motion = { duration: 0.22, ease: actEase(node) };
      const nearY = gsap.quickTo(near, "y", motion);
      const midY = gsap.quickTo(mid, "y", motion);
      const nearOpacity = gsap.quickTo(near, "opacity", motion);
      const midOpacity = gsap.quickTo(mid, "opacity", motion);
      const hazeY = gsap.quickTo(haze, "y", motion);

      function draw({ progress }: ScrollTrigger) {
        const travel = (progress - 0.5) * node!.offsetHeight;
        nearY(-travel * 0.5);
        midY(travel * 0.25);
        nearOpacity(0.58 - 0.46 * progress);
        midOpacity(0.12 + 0.4 * progress);
        hazeY(-travel * 0.2);
      }

      ScrollTrigger.create({
        trigger: node,
        start: "top bottom",
        end: "bottom top",
        onUpdate: draw,
        onRefresh: draw,
        onToggle: ({ isActive }) => {
          node.dataset.drifting = String(isActive);
        },
      });
      return () => {
        delete node.dataset.drifting;
      };
    });
    return () => media.revert();
  }, []);

  return (
    <div
      ref={bridge}
      className="act-time-bridge"
      aria-hidden="true"
      style={
        {
          "--bridge-from": hourColor(from),
          "--bridge-to": hourColor(to),
          "--bridge-blend": texture ? `url("/art/v9/blend/blend-${texture}.webp")` : "none",
        } as CSSProperties
      }
    >
      <div className="act-bridge-haze" />
      <div className="act-bridge-blend" />
      <div className="act-bridge-clouds">
        <div className="act-bridge-mid" />
        <div className="act-bridge-near" />
      </div>
      <div className="act-bridge-dust">
        {dust.map(([x, y, size, duration, delay]) => (
          <i
            key={x}
            style={
              {
                "--dust-x": `${x}%`,
                "--dust-y": `${y}%`,
                "--dust-size": `${size}px`,
                "--dust-duration": `${duration}s`,
                "--dust-delay": `${delay}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
