import Image from "next/image";
import type { AppPlace } from "@/components/layout/app-places";
import { Nimbo } from "@/components/town/Nimbo";

/**
 * Capa do modo de estudo, com a arte dedicada dele. É só moldura: recolhe sozinha
 * quando a tela tem uma sessão em andamento (`data-study-session`).
 */
export function PlaceCover({ place }: { place: AppPlace }) {
  return (
    <div className="place-cover" data-place={place.id}>
      <div className="place-cover-art">
        <Image src={`/town/modes/${place.id}.webp`} alt="" fill sizes="100vw" priority />
      </div>
      <span className="place-cover-glow" aria-hidden="true" />
      <div className="place-cover-text">
        <span className="place-cover-nimbo">
          <Nimbo pose="wave" />
        </span>
        <p>{place.place}</p>
      </div>
    </div>
  );
}
