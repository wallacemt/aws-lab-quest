import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { GameMode } from "@/features/utils/home-apps";
import { PLACE_NAMES } from "@/features/utils/home-places";

export function PlaceCard({ mode, badge }: { mode: GameMode; badge?: string }) {
  return (
    <Link href={`/${mode.id}`} className="home-card">
      <span className="home-card-art">
        <Image
          src={`/town/places/${mode.id}.webp`}
          alt=""
          fill
          sizes="(max-width: 600px) 120px, (max-width: 1000px) 50vw, 400px"
        />
        {badge && <span className="home-badge">{badge}</span>}
      </span>
      <span className="home-card-text">
        <span className="home-place">{PLACE_NAMES[mode.id]}</span>
        <strong>{mode.title}</strong>
        <span className="home-card-lead">{mode.description}</span>
        <span className="home-card-cta">
          {mode.cta}
          <ArrowRight size={18} aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}
