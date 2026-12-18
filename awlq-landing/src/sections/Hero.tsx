import { useEffect, useRef } from "react";
import { StartLink } from "../components/StartLink";
import { useArt } from "../art";
import { ArtImage, Art, Sprite } from "../components/art";
import { appLink } from "../services/landing-api";
import { gsap, reducedMotion } from "../smooth-scroll";
import { NimboSprite } from "../story/NimboSprite";
import { useI18n } from "../i18n";
import { reactWithNimbo } from "../story/reaction";

const layers = [
  ["sky", 1440, 0], ["clouds", 720, 6], ["far", 900, -12],
  ["near", 900, -22],
] as const;
export function Hero({ entered }: { entered: boolean }) {
  const root = useRef<HTMLElement>(null);
  const { t } = useI18n();
  const scroll = useArt()("scrollHint");
  const dialogue = t("greeting");
  const still = reducedMotion();

  useEffect(() => {
    const hero = root.current;
    if (!hero || !entered || still) return;
    const context = gsap.context(() => {
      gsap.to(".hero-layer img", {
        y: (index) => layers[index][2], ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.8, anticipatePin: 1 },
      });
    }, hero);
    return () => context.revert();
  }, [entered, still]);

  return (
    <section ref={root} id="inicio" tabIndex={-1} className="hero" data-chapter="0" aria-labelledby="hero-title">
      <div className="hero-world" aria-hidden="true">
        {layers.map(([name, height]) => <div key={name} className={`hero-layer layer-${name}`}>
          {name === "sky" ? <Art className="hero-sky-art" name="/art/v6/bg/ch1-dawn.png" width={836} height={470}
            alt="" loading="eager" fetchPriority="high" /> : <ArtImage src={`/art/hero-${name}.png`} width={2560} height={height} alt="" decoding="async"
            loading="eager" fetchPriority="low" />}
        </div>)}
      </div>
      <div className="shell hero-inner">
        <div className="hero-island">
          <Art name="hero/island-desk" width={1200} height={900} loading="eager" fetchPriority="high" />
          <span className="story-anchor"><span className="static-nimbo"><NimboSprite pose="idle-blink" eager /></span></span>
        </div>
        <div className="hero-dialog pixel-frame">
          <p className="pixel-label hero-speaker">Nimbo</p>
          <h1 id="hero-title" className="dialog-line">{dialogue}</h1>
          <div className="actions">
            <StartLink href={appLink("/register")} onFocus={() => reactWithNimbo("point")}>{t("play")}</StartLink>
            <a href="#jornada" className="text-link" data-cursor="pointer">{t("follow")} {scroll.name ? <Sprite name={scroll.name} eager className="hero-scroll-hint" /> : "↓"}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
