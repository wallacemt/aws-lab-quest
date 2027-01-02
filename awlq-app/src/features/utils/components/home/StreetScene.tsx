"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Link from "next/link";
import { Nimbo, type NimboPose } from "@/components/town/Nimbo";
import { STREET_BUILDINGS, type StreetBuilding } from "@/features/utils/home-places";

// Posições em % de cada arte: x e y valem para o desktop, mx e my para o celular.
const LAMPS = [
  { x: 29.7, y: 49.8, mx: 23.5, my: 49 },
  { x: 72.8, y: 49.8, mx: 72.5, my: 49 },
];
const DOVES = [
  { x: 15, y: 73, mx: 12, my: 63, fly: -14 },
  { x: 19.5, y: 76.5, mx: 80, my: 65.5, fly: 9 },
  { x: 23, y: 72, mx: 87, my: 62, fly: 16 },
  { x: 78, y: 75, mx: 0, my: 0, fly: 12 },
  { x: 82, y: 72, mx: 0, my: 0, fly: -9 },
];
const DROPS = [-8, -5, -2, 1, 4, 7];
const PETALS = [
  { x: 24, time: 17, lag: 3 },
  { x: 47, time: 21, lag: 12 },
  { x: 71, time: 19, lag: 8 },
  { x: 96, time: 23, lag: 17 },
];
const FIREFLIES = [
  { x: 9, y: 66 },
  { x: 36, y: 58 },
  { x: 63, y: 63 },
  { x: 91, y: 57 },
];
const CLOUDS = [
  { art: "a", top: 5, size: 13, time: 110, lag: 20 },
  { art: "b", top: 14, size: 9, time: 140, lag: 95 },
  { art: "c", top: 9, size: 7, time: 125, lag: 60 },
];
const HOME = { x: 34, mx: 24 };
const MS_PER_STEP = 42;

/** Tempo de voo dos pombos; combina com a transição de .home-dove. */
const FLIGHT_MS = 1500;
const DOVES_AWAY_MS = 6000;

const percent = ({ left, top, width, height }: StreetBuilding["box"], prefix = "") => ({
  [`--${prefix}l`]: `${left}%`,
  [`--${prefix}t`]: `${top}%`,
  [`--${prefix}w`]: `${width}%`,
  [`--${prefix}h`]: `${height}%`,
});

/**
 * Praça da cidade: cada prédio leva a uma ferramenta, e o Nimbo anda até o prédio apontado.
 * Os pombos voam quando ele ou o cursor passa, e a fonte esguicha ao clique.
 */
export function StreetScene({ enabled, greeting }: { enabled: string[]; greeting: string }) {
  const buildings = STREET_BUILDINGS.filter(({ id }) => enabled.includes(id));
  const [spot, setSpot] = useState({ ...HOME, line: "", time: 0, left: false });
  const [walking, setWalking] = useState(false);
  const [poked, setPoked] = useState(false);
  const [doves, setDoves] = useState<"ground" | "away" | "back">("ground");
  const [splashes, setSplashes] = useState(0);
  const walkTimer = useRef(0);
  const pokeTimer = useRef(0);
  const doveTimer = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(walkTimer.current);
      window.clearTimeout(pokeTimer.current);
      window.clearTimeout(doveTimer.current);
    },
    [],
  );

  function scatter() {
    if (doves !== "ground") return;
    setDoves("away");
    doveTimer.current = window.setTimeout(() => {
      setDoves("back");
      doveTimer.current = window.setTimeout(() => setDoves("ground"), FLIGHT_MS);
    }, DOVES_AWAY_MS);
  }

  /** Profundidade: céu, prédios e Nimbo acompanham o cursor em ritmos diferentes. */
  function look(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const { style } = event.currentTarget;
    style.setProperty("--px", ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
    style.setProperty("--py", ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
  }

  function walkTo(building: StreetBuilding | null) {
    // Longe das bordas, para o balão caber inteiro.
    const x = building ? Math.min(90, building.box.left + building.box.width / 2) : HOME.x;
    const mx = building?.mobile ? building.mobile.left + building.mobile.width / 2 : HOME.mx;
    const distance = Math.abs(x - spot.x);
    const time = Math.min(1800, Math.max(350, distance * MS_PER_STEP));
    setSpot({ x, mx, line: building?.line ?? "", time, left: x < spot.x });
    if (DOVES.some((dove) => dove.x > Math.min(x, spot.x) && dove.x < Math.max(x, spot.x))) {
      scatter();
    }
    window.clearTimeout(walkTimer.current);
    setWalking(distance > 0);
    walkTimer.current = window.setTimeout(() => setWalking(false), time);
  }

  function poke() {
    window.clearTimeout(pokeTimer.current);
    setPoked(true);
    pokeTimer.current = window.setTimeout(() => setPoked(false), 1400);
  }

  let pose: NimboPose = spot.line ? "point" : "idle";
  if (walking) pose = "walk1";
  if (poked) pose = "surprise";
  const line = poked ? "Ei, faz cócegas!" : spot.line || greeting;

  return (
    <div className="home-street" onPointerMove={look}>
      <div className="home-stage">
        <picture className="home-art">
          <source media="(max-width: 860px)" srcSet="/town/scenes/city-square-mobile.webp" />
          <img src="/town/scenes/city-square.webp" alt="" fetchPriority="high" />
        </picture>
        <picture className="home-art home-art-night">
          <source media="(max-width: 860px)" srcSet="/town/scenes/city-square-mobile-night.webp" />
          <img src="/town/scenes/city-square-night.webp" alt="" loading="lazy" />
        </picture>
        <div className="home-sky" aria-hidden="true">
          {CLOUDS.map(({ art, top, size, time, lag }) => (
            <span
              key={art}
              className="home-cloud"
              data-art={art}
              style={{
                top: `${top}%`,
                width: `${size}cqw`,
                animationDuration: `${time}s`,
                animationDelay: `${-lag}s`,
              }}
            />
          ))}
          <span className="home-flock">
            <i />
            <i />
            <i />
          </span>
        </div>
        {LAMPS.map(({ x, y, mx, my }, index) => (
          <span
            key={x}
            className="home-lamp home-spot"
            aria-hidden="true"
            style={
              {
                "--l": `${x}%`,
                "--t": `${y}%`,
                "--ml": `${mx}%`,
                "--mt": `${my}%`,
                animationDelay: `${index * -1.3}s`,
              } as CSSProperties
            }
          />
        ))}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="home-fountain"
          onClick={() => setSplashes((count) => count + 1)}
        >
          {DROPS.map((dx, index) => (
            <i
              key={dx}
              style={{ "--dx": dx, animationDelay: `${index * -0.37}s` } as CSSProperties}
            />
          ))}
          {splashes > 0 && (
            <span key={splashes} className="home-splash">
              {DROPS.map((dx) => (
                <i key={dx} style={{ "--dx": dx * 1.6 } as CSSProperties} />
              ))}
            </span>
          )}
        </button>
        <nav aria-label="Prédios da praça">
          {buildings.map((building) => (
            <Link
              key={building.id}
              href={`/${building.id}`}
              className="home-building"
              data-mobile={Boolean(building.mobile)}
              data-high={building.highSign}
              style={
                {
                  ...percent(building.box),
                  ...(building.mobile && percent(building.mobile, "m")),
                } as CSSProperties
              }
              onPointerEnter={(event) => event.pointerType === "mouse" && walkTo(building)}
              onPointerLeave={(event) => event.pointerType === "mouse" && walkTo(null)}
              onFocus={() => walkTo(building)}
              onBlur={() => walkTo(null)}
            >
              <span className="home-sign">{building.label}</span>
            </Link>
          ))}
        </nav>
        <div className="home-life" aria-hidden="true">
          {DOVES.map(({ x, y, mx, my, fly }, index) => (
            <span
              key={x}
              className="home-dove home-spot"
              data-state={doves}
              data-mobile={mx > 0}
              onPointerEnter={scatter}
              style={
                {
                  "--l": `${x}%`,
                  "--t": `${y}%`,
                  "--ml": `${mx}%`,
                  "--mt": `${my}%`,
                  "--fly": fly,
                  transitionDelay: doves === "ground" ? "0ms" : `${index * 60}ms`,
                } as CSSProperties
              }
            >
              <i data-flip={fly > 0} style={{ animationDelay: `${index * -0.9}s` }} />
            </span>
          ))}
          {PETALS.map(({ x, time, lag }) => (
            <i
              key={x}
              className="home-petal"
              style={{
                left: `${x}%`,
                animationDuration: `${time}s`,
                animationDelay: `${-lag}s`,
              }}
            />
          ))}
          {FIREFLIES.map(({ x, y }, index) => (
            <i
              key={x}
              className="home-firefly"
              style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${index * -1.7}s` }}
            />
          ))}
        </div>
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="home-nimbo"
          onClick={poke}
          style={
            {
              "--x": spot.x,
              "--mx": spot.mx,
              transitionDuration: `${spot.time}ms`,
            } as CSSProperties
          }
        >
          <span
            key={line}
            className="home-bubble"
            data-hidden={walking && !poked}
            data-idle={!spot.line && !poked}
          >
            {line}
          </span>
          <span className="home-nimbo-body" data-flip={walking && spot.left}>
            <Nimbo pose={pose} />
          </span>
        </button>
      </div>
    </div>
  );
}
