"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import "@/components/town/town.css";
import "./auth-scene.css";

const SCENES = {
  gate: "gate-dawn",
  registry: "registry-dawn",
  keysmith: "keysmith-dusk",
} as const;

type Scene = keyof typeof SCENES;

const SCENE_BY_SEGMENT: Record<string, Scene> = {
  register: "registry",
  "forgot-password": "keysmith",
  "reset-password": "keysmith",
};

/** Entrada da cidade. A cena fica montada entre as telas e troca com fusão, como quem anda até o lugar. */
export function AuthScene({ children }: { children: ReactNode }) {
  const [segment] = useSelectedLayoutSegments();
  const scene = SCENE_BY_SEGMENT[segment] ?? "gate";
  const [visited, setVisited] = useState<Scene[]>([scene]);
  if (!visited.includes(scene)) setVisited([...visited, scene]);

  return (
    <div className="town auth-scene" data-scene={scene}>
      <div className="auth-backdrop" aria-hidden="true">
        {visited.map((name) => (
          <picture key={name} data-active={name === scene}>
            <source
              media="(max-width: 860px)"
              srcSet={`/town/scenes/${SCENES[name]}-mobile.webp`}
            />
            <img src={`/town/scenes/${SCENES[name]}.webp`} alt="" fetchPriority="high" />
          </picture>
        ))}
      </div>
      <Link href="/" prefetch={false} className="auth-brand" aria-label="Lab Quest, página inicial">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG local */}
        <img src="/town/brand/lq-lockup-horizontal.svg" alt="" width={144} height={48} />
      </Link>
      <main className="auth-main">{children}</main>
    </div>
  );
}
