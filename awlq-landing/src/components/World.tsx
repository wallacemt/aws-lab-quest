import type { ReactNode } from "react";
import { Art } from "./art";

const skies = {
  day: "ch2-day", study: "ch3-study", review: "ch4-review", arena: "ch5-arena",
  levels: "ch6-levels", dusk: "ch7-dusk", night: "ch8-night",
} as const;

export function World({ sky, children }: { sky: keyof typeof skies; children: ReactNode }) {
  const bank = sky === "night" ? "night" : sky === "dusk" || sky === "levels" ? "dusk" : "day";
  return (
    <div className={`world sky-${sky}`}>
      <div className="sky-layer" aria-hidden="true">
        <Art className="sky-image" name={`/art/v6/bg/${skies[sky]}.png`} />
        <Art className="sky-bank" name={`/art/v6/clouds/bank-${bank}.png`} />
      </div>
      {children}
    </div>
  );
}
