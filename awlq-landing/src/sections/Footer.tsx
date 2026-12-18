import { useI18n } from "../i18n";
import { useInView } from "../hooks/useInView";
import { Scene } from "../components/Scene";
import { useArt } from "../art";
import { Art, LoadedImage, Sprite } from "../components/art";
import { NimboSprite } from "../story/NimboSprite";
import { Portal } from "../components/Portal";
import { appLink, type LandingData } from "../services/landing-api";
import { useEffect, useRef, useState } from "react";

export function Footer({ data }: { data: LandingData }) {
  const { t } = useI18n();
  const art = useArt();
  const wide = art("footerWide").available, tall = art("footerTall").available;
  const v4 = wide || tall;
  const shared = wide && tall && art("ctaWide").available && art("ctaTall").available;
  const stars = art("footerStars"), sleeping = art("sleeping");
  const root = useRef<HTMLElement>(null);
  const near = useInView(root, "600px", true);
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!awake) return;
    const timer = window.setTimeout(() => setAwake(false), 3600);
    return () => clearTimeout(timer);
  }, [awake]);
  const github = import.meta.env.VITE_GITHUB_URL || "https://github.com/wallacemt/aws-lab-quest";
  const changelog = data.features.find((feature) => feature.key === "changelog");
  return (
    <footer ref={root} className={`footer${v4 ? " footer-v4" : ""}${shared ? " footer-shared" : ""}`} id="rodape" role="contentinfo" aria-label={t("footer")}>
      {v4 && <div className="night-stage" aria-hidden="true">
        <Scene className="night-scene" wide="footerWide" tall="footerTall" />
        {stars.name && <Sprite className="night-stars" name={stars.name} />}
      </div>}
      <div className="shell footer-main">
        <div className="footer-about">
          <a className="footer-logo" href="#inicio" data-cursor="pointer">
            <LoadedImage src="/logo.png" alt={t("home")} width="72" height="72" loading="lazy" decoding="async" />
          </a>
        </div>
        <nav className="footer-portals" aria-label={t("footerNav")}>
          <Portal night kind="signup" href={appLink("/register")}>{t("signup")}</Portal>
          <Portal night kind="login" href={appLink("/login")}>{t("login")}</Portal>
          <Portal night kind="changelog" href={data.changelog.length ? "#changelog" : appLink(changelog?.href ?? "/changelog")}>{t("changelog")}</Portal>
          <Portal night kind="github" href={github}>GitHub</Portal>
          <Portal night kind="privacy" href={appLink("/privacidade")}>{t("privacy")}</Portal>
        </nav>
        {v4 && <button type="button" className={`night-nimbo-button${awake ? " is-awake" : ""}`} aria-label={t(awake ? "nimboAwake" : "wakeNimbo")}
          onClick={() => { if (!awake) setAwake(true); }}>
          {awake ? <Sprite name="nimbo/wake" width={128} columns={6} duration={520} once /> : sleeping.name && <Sprite name={sleeping.name} fluid />}
          <span className="dream-bubble" aria-hidden={awake || undefined}>
            {near && <Art upgrade="dreamBubble" className="plate-art" />}{t("dreamBubble")}</span>
        </button>}
      </div>
      {!v4 && <div className="footer-landscape" aria-hidden="true">
        <Art className="footer-scene" name="portals/footer-night-v2" />
        <div className="footer-rest">
          <Art name="story/podium" />
          <div className="footer-nimbo"><NimboSprite pose="sleep" /></div>
        </div>
      </div>}
      <div className="shell">
        <p className="night-signoff">
          <Art className="night-plate" name="/art/v6/footer/copy-plate-dark.png" />
          {t("footerSignoff")}
        </p>
        <div className="footer-meta">
          <p>{t("independent")}</p>
          <p>© {new Date().getFullYear()} AWS Quest</p>
          {data.version && <p className="pixel-label version-tag">v{data.version.replace(/^v/i, "")}</p>}
        </div>
      </div>
    </footer>
  );
}
