import { useI18n } from "../i18n";
import { Art, Sprite } from "../components/art";
import { useArt } from "../art";
import { useRef, type CSSProperties } from "react";
import { useInView } from "../hooks/useInView";
import { PixelLink } from "../components/PixelLink";
import { StartLink } from "../components/StartLink";
import { appLink, type Certification } from "../services/landing-api";
import { CertificationBadge } from "./Collections";
import { Scene } from "../components/Scene";
import { NimboSprite } from "../story/NimboSprite";

export function FinalCta({ certification }: { certification?: Certification }) {
  const stage = useRef<HTMLElement>(null);
  const visible = useInView(stage, "600px", true);
  const art = useArt();
  const v4 = art("ctaWide").available || art("ctaTall").available;
  const crowned = art("crowned"), confetti = art("confetti");
  const frame = art("buttonFrame"), states = art("buttonStates");
  const ctaButton = art("ctaButton");
  const { t } = useI18n();
  return (
    <section ref={stage} className={`chapter chapter-8 final-content${v4 ? " final-v4" : ""}`} id="partida" data-chapter={7} aria-labelledby="chapter-title-8">
      {v4 && visible && <Scene className="final-bg" wide="ctaWide" tall="ctaTall" />}
      <div className="shell final-inner">
        <p className="pixel-label readable-label">{t("chapter", { n: 8 })}</p>
        <div className="final-message">
          {visible && <Art upgrade="ctaTitlePlate" className="plate-art" />}
          <h2 id="chapter-title-8">{t("finalTitle")}</h2>
        </div>
        <p className="final-benefit">{t("finalBenefit")}</p>
        {v4 && <div className="victory-stage" aria-hidden="true">
          {crowned.name && <Sprite className="victory-nimbo" name={crowned.name} fluid />}
          {confetti.name && <Sprite className="victory-confetti" name={confetti.name} />}
        </div>}
        {!v4 && <div className="final-scene">
          <Sprite className="final-scene-portal" name="portals/portal-signup" />
          <div className="final-podium">
            <span className="story-anchor"><NimboSprite pose="dance" level={6} /></span>
            <Art name="ranking/podium" />
            {certification?.badgeImageUrl && <figure className="final-badge">
              <CertificationBadge certification={certification} />
              <figcaption className="sr-only">{certification.name}</figcaption>
            </figure>}
          </div>
          <Art className="final-chest" name="portals/chest-open" />
          <Sprite name="fx/confetti" className="final-confetti" duration={1150} />
          <Sprite name="fx/confetti" className="final-confetti final-confetti-right" duration={1150} />
        </div>}
        <div className="final-actions">
          {ctaButton.url
            ? <a className="victory-button is-v5-button" data-cursor="pointer" href={appLink("/register")}>
              {visible && <Art upgrade="ctaButton" className="plate-art" />}{t("signupFree")}</a>
            : frame.url && states.url
            ? <a className="victory-button" data-cursor="pointer" href={appLink("/register")}
              style={visible ? { "--victory-frame": frame.imageSet, "--victory-states": states.imageSet, "--victory-slice": frame.meta?.nine_slice } as CSSProperties : undefined}>
              {t("signupFree")}
            </a>
            : <StartLink href={appLink("/register")}>{t("signupFree")}</StartLink>}
          <PixelLink ghost href={appLink("/login")}>{t("login")}</PixelLink>
        </div>
        <p className="final-microcopy">{t("finalMicrocopy")}</p>
      </div>
    </section>
  );
}
