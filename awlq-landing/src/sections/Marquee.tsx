import { ArtImage } from "../components/art";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useInView } from "../hooks/useInView";
import type { Certification } from "../services/landing-api";

const badgeFallback = "/art/stats/certificacoes.png";

function CertificationBadge({ badgeImageUrl }: Certification) {
  const [failed, setFailed] = useState(false);
  return (
    <ArtImage src={!failed && badgeImageUrl ? badgeImageUrl : badgeFallback}
      onError={() => setFailed(true)} width="48" height="48" alt="" loading="lazy" decoding="async" />
  );
}

export function Marquee({ certifications }: { certifications: Certification[] }) {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const visible = useInView(root);
  const [canLoop, setCanLoop] = useState(false);

  useEffect(() => {
    const section = root.current;
    const items = list.current;
    if (!section || !items) return;
    const observer = new ResizeObserver(() => setCanLoop(items.offsetWidth > section.clientWidth));
    observer.observe(section);
    observer.observe(items);
    return () => observer.disconnect();
  }, [certifications]);

  if (!certifications.length) return null;
  return (
    <section ref={root} className={`marquee-section${visible ? " is-visible" : ""}`} aria-labelledby="certifications-title">
      <h2 className="pixel-label" id="certifications-title">Certificações AWS</h2>
      <div className={`marquee${canLoop ? " marquee-loop" : ""}`} tabIndex={canLoop ? 0 : undefined}>
        <div className="marquee-track" style={{ "--travel-time": `${certifications.length * 4}s` } as CSSProperties}>
          {[0, 1].map((copy) => (
            <ul key={copy} ref={copy ? undefined : list} aria-hidden={copy ? true : undefined}>
              {certifications.map((cert) => (
                <li key={cert.code} className="pixel-box">
                  <CertificationBadge {...cert} />
                  <div><strong className="pixel-label">{cert.code}</strong><span>{cert.name}</span></div>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
