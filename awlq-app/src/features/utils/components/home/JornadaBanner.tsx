import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JORNADA_MODE, PLACE_NAMES } from "@/features/utils/home-places";

/** Seção especial da Jornada do Herói: a arte ocupa a largura toda, fora da grade de modos. */
export function JornadaBanner({ stages }: { stages: number }) {
  return (
    <section aria-labelledby="jornada-title">
      <Link href="/jornada" className="home-quest">
        <Image
          src="/town/modes/jornada.webp"
          alt=""
          fill
          sizes="(max-width: 600px) 240vw, (max-width: 1200px) 100vw, 1160px"
        />
        <span className="home-quest-sparks" aria-hidden="true" />
        <span className="home-quest-text">
          <span className="home-place">{PLACE_NAMES.jornada}</span>
          <h2 id="jornada-title">{JORNADA_MODE.title}</h2>
          <span>{JORNADA_MODE.description}</span>
          <span className="home-quest-cta">
            {JORNADA_MODE.cta}
            <ArrowRight size={20} aria-hidden="true" />
          </span>
          <span className="home-quest-count">{stages} fases até a certificação</span>
        </span>
      </Link>
    </section>
  );
}
