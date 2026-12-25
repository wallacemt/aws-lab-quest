"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { Nimbo, type NimboPose } from "@/components/town/Nimbo";
import { AuthStatusContext, IDLE_REPORT, type AuthStatus } from "./auth-status";
import "@/components/town/town.css";
import "./auth-scene.css";

type Field = "text" | "email" | "password" | null;
type Mood = { pose: NimboPose; line: string };

/** Posições em % da arte de desktop (2752×1536). */
const SCENES = {
  gate: {
    art: "gate-dawn",
    nimbo: { x: 29, y: 79, size: 12, counter: false },
    lamps: [
      { x: 15.2, y: 45 },
      { x: 47.5, y: 46 },
    ],
    hello: { pose: "wave", line: "Oi! O portão está aberto." },
  },
  registry: {
    art: "registry-dawn",
    nimbo: { x: 36.2, y: 60.5, size: 10.5, counter: true },
    lamps: [
      { x: 19.5, y: 57 },
      { x: 53.2, y: 57 },
    ],
    hello: { pose: "wave", line: "Vamos fazer seu passaporte?" },
  },
  keysmith: {
    art: "keysmith-dusk",
    nimbo: { x: 35.8, y: 64, size: 9, counter: true },
    lamps: [{ x: 36, y: 52.5 }],
    hello: { pose: "think", line: "Perdeu a chave? Eu ajudo." },
  },
} as const satisfies Record<
  string,
  {
    art: string;
    /** `counter`: ele fica atrás do balcão, que esconde os pés. */
    nimbo: { x: number; y: number; size: number; counter: boolean };
    lamps: readonly { x: number; y: number }[];
    hello: Mood;
  }
>;

type Scene = keyof typeof SCENES;

const SCENE_BY_SEGMENT: Record<string, Scene> = {
  register: "registry",
  "forgot-password": "keysmith",
  "reset-password": "keysmith",
};

const CLOUDS = [
  { art: "cloud-a", y: 14, size: 9, time: 110, lag: 38 },
  { art: "cloud-b", y: 82, size: 12, time: 84, lag: 60 },
  { art: "cloud-c", y: 34, size: 5, time: 140, lag: 90 },
  { art: "sky-boat", y: 22, size: 5, time: 96, lag: 58 },
];
const PETALS = [
  { x: 8, size: 10, time: 17, lag: 0 },
  { x: 24, size: 7, time: 21, lag: 6 },
  { x: 41, size: 9, time: 19, lag: 11 },
  { x: 58, size: 6, time: 24, lag: 3 },
  { x: 72, size: 9, time: 18, lag: 8 },
  { x: 88, size: 7, time: 22, lag: 14 },
];
const FIREFLIES = [
  { x: 14, y: 66 },
  { x: 27, y: 78 },
  { x: 47, y: 70 },
  { x: 58, y: 56 },
  { x: 63, y: 82 },
];

function moodOf(status: AuthStatus, field: Field, poked: boolean, hello: Mood): Mood {
  if (status === "success") return { pose: "cheer", line: "Tudo certo!" };
  if (status === "busy") return { pose: "walk1", line: "Só um instante…" };
  if (poked) return { pose: "surprise", line: "Ei, faz cócegas!" };
  if (status === "error") return { pose: "think", line: "Hmm, algo não bateu." };
  if (field === "password") return { pose: "blink", line: "Prometo não olhar." };
  if (field === "email") return { pose: "point", line: "Seu e-mail vai aqui." };
  if (field === "text") return { pose: "read", line: "Anotando no livro…" };
  return hello;
}

function fieldOf(target: EventTarget): Field {
  if (!(target instanceof HTMLInputElement)) return null;
  // `autocomplete` continua o mesmo quando a senha está visível.
  if (target.autocomplete.includes("password")) return "password";
  if (target.type === "email") return "email";
  return target.type === "text" ? "text" : null;
}

/** Entrada da cidade. A cena fica montada entre as telas e troca com fusão, como quem anda até o lugar. */
export function AuthScene({ children }: { children: ReactNode }) {
  const [segment] = useSelectedLayoutSegments();
  const scene = SCENE_BY_SEGMENT[segment] ?? "gate";
  const [visited, setVisited] = useState<Scene[]>([scene]);
  if (!visited.includes(scene)) setVisited([...visited, scene]);

  const root = useRef<HTMLDivElement>(null);
  const pokeTimer = useRef(0);
  const [{ status }, setReport] = useState(IDLE_REPORT);
  const [field, setField] = useState<Field>(null);
  const [poked, setPoked] = useState(false);

  useParallax(root);
  useEffect(() => () => window.clearTimeout(pokeTimer.current), []);

  const poke = useCallback(() => {
    window.clearTimeout(pokeTimer.current);
    setPoked(true);
    pokeTimer.current = window.setTimeout(() => setPoked(false), 1400);
  }, []);

  const { nimbo, hello } = SCENES[scene];
  const mood = moodOf(status, field, poked, hello);

  return (
    <div ref={root} className="town auth-scene" data-scene={scene} data-status={status}>
      <div className="auth-backdrop" aria-hidden="true">
        <div className="auth-stage">
          {visited.map((name) => (
            <div key={name} className="auth-layer" data-active={name === scene}>
              <picture>
                <source
                  media="(max-width: 860px)"
                  srcSet={`/town/scenes/${SCENES[name].art}-mobile.webp`}
                />
                <img src={`/town/scenes/${SCENES[name].art}.webp`} alt="" fetchPriority="high" />
              </picture>
              {SCENES[name].lamps.map((lamp, index) => (
                <span
                  key={lamp.x}
                  className="auth-lamp"
                  style={{
                    left: `${lamp.x}%`,
                    top: `${lamp.y}%`,
                    animationDelay: `${index * -1.7}s`,
                  }}
                />
              ))}
            </div>
          ))}
          <div className="auth-sky">
            {CLOUDS.map(({ art, y, size, time, lag }) => (
              <span
                key={art}
                className="auth-drift"
                data-art={art}
                style={{
                  top: `${y}%`,
                  width: `${size}cqw`,
                  animationDuration: `${time}s`,
                  animationDelay: `${-lag}s`,
                }}
              />
            ))}
          </div>
          {scene === "keysmith" && <DuskLights />}
          <button
            type="button"
            tabIndex={-1}
            className="auth-nimbo"
            data-counter={nimbo.counter}
            onClick={poke}
            style={
              {
                left: `${nimbo.x}%`,
                top: `${nimbo.y}%`,
                "--nimbo-size": `${nimbo.size}cqw`,
              } as CSSProperties
            }
          >
            <span key={mood.line} className="auth-bubble">
              {mood.line}
            </span>
            <span className="auth-nimbo-window">
              <span key={mood.pose} className="auth-nimbo-body">
                <Nimbo pose={mood.pose} />
              </span>
            </span>
          </button>
        </div>
        {scene !== "keysmith" &&
          PETALS.map(({ x, size, time, lag }) => (
            <span
              key={x}
              className="auth-petal"
              style={{
                left: `${x}%`,
                width: size,
                height: size,
                animationDuration: `${time}s`,
                animationDelay: `${-lag}s`,
              }}
            />
          ))}
      </div>
      <Link href="/" prefetch={false} className="auth-brand" aria-label="Lab Quest, página inicial">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG local */}
        <img src="/town/brand/lq-lockup-horizontal.svg" alt="" width={144} height={48} />
      </Link>
      <main
        className="auth-main"
        onFocus={(event: FocusEvent) => setField(fieldOf(event.target))}
        onBlur={() => setField(null)}
      >
        <AuthStatusContext value={setReport}>{children}</AuthStatusContext>
      </main>
    </div>
  );
}

function DuskLights() {
  return (
    <>
      <span className="auth-star" />
      {FIREFLIES.map(({ x, y }, index) => (
        <span
          key={x}
          className="auth-firefly"
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${index * -1.3}s` }}
        />
      ))}
    </>
  );
}

/** O ponteiro move as camadas da cena por variáveis CSS, sem renderizar o React a cada quadro. */
function useParallax(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const element = root.current;
    const allowed = window.matchMedia(
      "(hover: hover) and (min-width: 861px) and (prefers-reduced-motion: no-preference)",
    );
    if (!element) return;
    let frame = 0;

    function move(event: PointerEvent) {
      if (frame || !allowed.matches) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        element!.style.setProperty("--px", (event.clientX / innerWidth - 0.5).toFixed(3));
        element!.style.setProperty("--py", (event.clientY / innerHeight - 0.5).toFixed(3));
      });
    }
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, [root]);
}
