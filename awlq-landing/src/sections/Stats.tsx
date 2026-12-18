import { ArtImage } from "../components/art";
import { useI18n } from "../i18n";
import { useEffect, useRef } from "react";
import { resetTilt, tilt } from "../components/tilt";
import type { LandingStats } from "../services/landing-api";
import { gsap, reducedMotion } from "../smooth-scroll";

const metrics = [
  { key: "questions", icon: "questoes", label: "questions" },
  { key: "simulados", icon: "missoes", label: "simulados" },
  { key: "users", icon: "xp", label: "users" },
  { key: "certifications", icon: "certificacoes", label: "certifications" },
] as const;


export function Stats({ stats }: { stats: LandingStats }) {
  const { t, number } = useI18n();
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".stat").forEach((card) => {
        const counter = card.querySelector<HTMLElement>("[data-count]")!;
        const progress = { value: 0 };
        const value = Number(counter.dataset.count);
        const bar = card.querySelector(".xp-track span");
        const sparkles = card.querySelectorAll(".stat-sparkle");
        const timeline = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 94%", once: true } });
        timeline.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: "power2.out" }, 0);
        timeline.to(progress, {
          value, duration: 1.1, ease: "power2.out",
          onStart: () => { counter.textContent = "0"; },
          onUpdate: () => { counter.textContent = number.format(Math.round(progress.value)); },
        }, 0);
        timeline.fromTo(card.querySelector(".stat-value"), { y: 0 }, { y: -7, duration: 0.13, yoyo: true, repeat: 1 });
        timeline.fromTo(sparkles, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.22, yoyo: true, repeat: 1 }, "<");
      });
    }, root);
    return () => ctx.revert();
  }, [stats, number]);

  return (
    <section ref={root} className="section stats-section" aria-labelledby="stats-title">
      <div className="shell">
        <div className="stats-heading"><h2 id="stats-title" className="subheading">{t("stats")}</h2></div>
        <div className="stats">
          {metrics.map(({ key, icon, label }) => (
            <article className="stat pixel-box" data-stat={key} key={key} onPointerMove={tilt} onPointerLeave={resetTilt}>
              <ArtImage src={`/art/stats/${icon}.png`} width="64" height="64" alt="" loading="lazy" decoding="async" />
              {["left", "right"].map((side) => <ArtImage key={side} className={`stat-sparkle sparkle-${side}`} src="/art/sprites/sparkle.png" alt="" width="26" height="26" loading="lazy" decoding="async" />)}
              <div className="stat-value pixel-label">
                <span className="sr-only">{number.format(stats[key])}</span>
                <span aria-hidden="true" data-count={stats[key]}>{number.format(stats[key])}</span>
              </div>
              <h3>{t(label)}</h3>
              <div className="xp-track" aria-hidden="true"><span /></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
