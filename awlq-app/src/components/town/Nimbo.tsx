import type { CSSProperties } from "react";
import "./nimbo.css";

// Ordem das células em /town/sprites/nimbo-poses.webp (6 colunas × 2 linhas).
const POSES = [
  "idle",
  "blink",
  "walk1",
  "walk2",
  "point",
  "cheer",
  "read",
  "think",
  "sleep",
  "surprise",
  "wave",
  "trophy",
] as const;

export type NimboPose = (typeof POSES)[number];

/** Mascote da cidade. Decorativo: o que ele "diz" precisa existir também em texto na tela. */
export function Nimbo({ pose = "idle", size }: { pose?: NimboPose; size?: number }) {
  const index = POSES.indexOf(pose);
  return (
    <span
      className="nimbo"
      data-pose={pose}
      aria-hidden="true"
      style={
        {
          width: size,
          backgroundPosition: `${(index % 6) * 20}% ${index < 6 ? 0 : 100}%`,
        } as CSSProperties
      }
    />
  );
}
