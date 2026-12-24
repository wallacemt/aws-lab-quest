import { useCallback, useRef } from "react";
import { useI18n } from "../i18n";
import { appLink } from "../services/landing-api";
import { PixelArrow } from "./shared/CtaButton";
import { useActProgress, type ActProgress } from "./shared/useActProgress";
import { WordReveal } from "./shared/WordReveal";

/**
 * Ato 2 — manifesto. Palco fixo na mesa do amanhecer: a frase acende palavra a palavra com o
 * scroll e, quando termina, o notebook "ganha" +10 XP.
 */
export function Act2Manifesto() {
  const { t } = useI18n();
  const track = useRef<HTMLElement>(null);
  const reveal = useRef<ActProgress | null>(null);

  const onProgress = useCallback((progress: number) => {
    const node = track.current;
    reveal.current?.(Math.min(1, progress / 0.7));
    if (!node) return;
    node.style.setProperty("--act-p", progress.toFixed(3));
    node.dataset.done = String(progress > 0.76);
  }, []);
  useActProgress(track, onProgress);

  return (
    <section
      ref={track}
      id="manifesto"
      className="act act2"
      data-act="2"
      data-nav="light"
      aria-labelledby="manifesto-title"
    >
      <div className="act-stage act2-stage">
        <div className="act2-copy">
          <p className="act-tag act-pixel">{t("v9ManifestoTag")}</p>
          <h2 id="manifesto-title" className="act2-line">
            <WordReveal text={t("v9Manifesto")} progressRef={reveal} />
          </h2>
          <a
            className="act-secondary act2-cta"
            href={appLink("/quiz-diario")}
            data-cursor="pointer"
          >
            <span>{t("v9ManifestoCta")}</span>
            <PixelArrow />
          </a>
        </div>
        <figure className="act2-scene">
          <img
            src="/art/v9/scenes/desk-dawn.webp"
            width={1680}
            height={2250}
            alt=""
            loading="lazy"
            decoding="async"
          />
          <span className="act2-xp act-pixel" aria-hidden="true">
            {t("v9XpChip")}
          </span>
        </figure>
      </div>
    </section>
  );
}
