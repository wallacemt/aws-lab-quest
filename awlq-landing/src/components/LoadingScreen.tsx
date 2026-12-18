import { useEffect, useState } from "react";
import { Art, Sprite } from "./art";
import { useArt, useArtReady } from "../art";
import { Scene } from "./Scene";
import { NimboSprite } from "../story/NimboSprite";
import { reducedMotion } from "../smooth-scroll";
import type { LandingProgress } from "../services/landing-api";
import { useI18n } from "../i18n";

const tips = ["tip1", "tip2", "tip3", "tip4"] as const;

export function LoadingScreen({ ready, progress }: { ready: boolean; progress: LandingProgress }) {
  const { t } = useI18n();
  const [tip, setTip] = useState(0);
  const still = reducedMotion();
  const art = useArt();
  const artReady = useArtReady();
  const flying = art("flying");
  const sky = art("loadingWide").available || art("loadingTall").available;

  useEffect(() => {
    if (ready || still) return;
    const timer = window.setInterval(() => setTip((value) => (value + 1) % tips.length), 2400);
    return () => clearInterval(timer);
  }, [ready, still]);

  return (
    <div className="loading-screen" aria-label={t("loadingLabel")}>
      {sky ? <Scene wide="loadingWide" tall="loadingTall" ultra="loadingUltra" className="loading-v4" />
        : artReady && <Art className="loading-bg" name="loading/bg" />}
      <div className="loading-content">
        {flying.name ? <Sprite name={flying.name} className="loading-fly" eager />
          : <NimboSprite pose={ready || still ? "idle-blink" : "walk"} still={still} eager />}
        <div className="loading-panel pixel-frame">
          <p role="status" className="pixel-label">{t("loading")}</p>
          <progress className="sr-only" max={1} value={progress ?? undefined} aria-label={t("loadingData")} />
          <div className="loading-bar" aria-hidden="true">
            <div className={`loading-fill${progress === null ? " is-indeterminate" : ""}`}
              style={progress === null ? undefined : { transform: `scaleX(${progress})` }} />
          </div>
          <div className="loading-tip"><Sprite name="loading/tips" width={32} columns={4} frame={tip} eager /><p>{t(tips[tip])}</p></div>
        </div>
      </div>
    </div>
  );
}
