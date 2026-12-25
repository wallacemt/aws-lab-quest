"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Nimbo, type NimboPose } from "@/components/town/Nimbo";
import { STREET_BUILDINGS, type StreetBuilding } from "@/features/utils/home-places";

// Lampiões e nuvens em % da arte de desktop.
const LAMPS = [17.8, 42.1, 61.2, 88.8];
const CLOUDS = [
  { art: "a", top: 13, size: 11, time: 110, lag: 20 },
  { art: "b", top: 20, size: 8, time: 140, lag: 95 },
  { art: "c", top: 9, size: 6, time: 125, lag: 60 },
];
const HOME = { x: 38, mx: 50 };
const MS_PER_STEP = 42;

const percent = ({ left, top, width, height }: StreetBuilding["box"], prefix = "") => ({
  [`--${prefix}l`]: `${left}%`,
  [`--${prefix}t`]: `${top}%`,
  [`--${prefix}w`]: `${width}%`,
  [`--${prefix}h`]: `${height}%`,
});

/** Rua principal: cada prédio leva a uma ferramenta, e o Nimbo anda até o prédio apontado. */
export function StreetScene({ enabled, greeting }: { enabled: string[]; greeting: string }) {
  const buildings = STREET_BUILDINGS.filter(({ id }) => enabled.includes(id));
  const [spot, setSpot] = useState({ ...HOME, line: "", time: 0, left: false });
  const [walking, setWalking] = useState(false);
  const [poked, setPoked] = useState(false);
  const walkTimer = useRef(0);
  const pokeTimer = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(walkTimer.current);
      window.clearTimeout(pokeTimer.current);
    },
    [],
  );

  function walkTo(building: StreetBuilding | null) {
    // Longe das bordas, para o balão caber inteiro.
    const x = building ? Math.min(90, building.box.left + building.box.width / 2) : HOME.x;
    const mx = building?.mobile ? building.mobile.left + building.mobile.width / 2 : HOME.mx;
    const distance = Math.abs(x - spot.x);
    const time = Math.min(1800, Math.max(350, distance * MS_PER_STEP));
    setSpot({ x, mx, line: building?.line ?? "", time, left: x < spot.x });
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
    <div className="home-street">
      <div className="home-stage">
        <picture className="home-art">
          <source media="(max-width: 860px)" srcSet="/town/scenes/main-street-mobile.webp" />
          <img src="/town/scenes/main-street.webp" alt="" fetchPriority="high" />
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
        </div>
        {LAMPS.map((x, index) => (
          <span
            key={x}
            className="home-lamp"
            aria-hidden="true"
            style={{ left: `${x}%`, animationDelay: `${index * -1.3}s` }}
          />
        ))}
        <nav aria-label="Prédios da rua principal">
          {buildings.map((building) => (
            <Link
              key={building.id}
              href={`/${building.id}`}
              className="home-building"
              data-mobile={Boolean(building.mobile)}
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
