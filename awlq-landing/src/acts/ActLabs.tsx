import { useCallback, useRef, type CSSProperties } from "react";
import { useI18n, type Message } from "../i18n";
import { appLink } from "../services/landing-api";
import { PixelArrow } from "./shared/CtaButton";
import { useActProgress } from "./shared/useActProgress";

const LAB_LINES = ["v9LabsLine1", "v9LabsLine2", "v9LabsLine3"] satisfies Message[];
const TASKS = ["v9LabsTask1", "v9LabsTask2", "v9LabsTask3"] satisfies Message[];
// Pontos da arte (% da cena): [x, y] no desktop (labs-workshop) e no mobile (labs-workshop-mobile).
const SPOTS = {
  funnel: { d: [31.4, 40], m: [19.6, 46.5], size: "9%" },
  dome: { d: [49.6, 29.5], m: [50, 40.5], size: "11%" },
  tray: { d: [69.2, 61], m: [83, 59], size: "11%" },
} as const;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Oficina dos Labs: o scroll conduz a transformação real do /lab — o texto de um laboratório entra
 * no funil, a cúpula da máquina acende e sai uma quest na bandeja, com tarefas e XP.
 * ponytail: demo roteirizada (marcada "Exemplo"); a IA não é chamada na landing (custo/abuso).
 */
export function ActLabs() {
  const { t } = useI18n();
  const track = useRef<HTMLElement>(null);

  const onProgress = useCallback((progress: number) => {
    const node = track.current;
    if (!node) return;
    const p = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : progress;
    node.style.setProperty("--feed", clamp((p - 0.05) / 0.3).toFixed(3));
    node.style.setProperty("--forge", clamp((p - 0.3) / 0.3).toFixed(3));
    node.style.setProperty("--out", clamp((p - 0.58) / 0.25).toFixed(3));
    node.dataset.step = p < 0.3 ? "feed" : p < 0.58 ? "forge" : "out";
    const done = Math.floor(clamp((p - 0.62) / 0.3) * (TASKS.length + 0.5));
    node.querySelectorAll<HTMLElement>(".labs-task").forEach((task, index) => {
      task.dataset.done = String(index < done);
    });
  }, []);
  useActProgress(track, onProgress);

  return (
    <section
      ref={track}
      id="labs"
      className="act labs"
      data-act="labs"
      data-nav="light"
      aria-labelledby="labs-title"
    >
      <div className="act-stage labs-stage">
        <div className="v10-scene" aria-hidden="true">
          <picture>
            <source
              media="(max-width: 760px)"
              srcSet="/art/v9/scenes/labs-workshop-mobile.webp"
              width={1536}
              height={2752}
            />
            <img
              src="/art/v9/scenes/labs-workshop.webp"
              width={2752}
              height={1536}
              alt=""
              loading="lazy"
              decoding="async"
            />
          </picture>
          {Object.entries(SPOTS).map(([key, { d, m, size }]) => (
            <i
              key={key}
              className={`labs-glow labs-glow-${key}`}
              style={
                {
                  "--x": `${d[0]}%`,
                  "--y": `${d[1]}%`,
                  "--mx": `${m[0]}%`,
                  "--my": `${m[1]}%`,
                  "--size": size,
                } as CSSProperties
              }
            />
          ))}
          <img
            className="labs-nimbo"
            src="/art/v9/scenes/nimbo-tinker.webp"
            width={256}
            height={256}
            alt=""
            loading="lazy"
          />
        </div>
        <header className="labs-head">
          <p className="act-tag act-pixel">{t("v9LabsTag")}</p>
          <h2 id="labs-title" className="labs-title">
            {t("v9LabsTitle")}
          </h2>
          <p className="labs-lede">{t("v9LabsLede")}</p>
        </header>
        <div className="labs-flow" aria-hidden="true">
          <article className="labs-paper">
            <p className="labs-label act-pixel">
              {t("v9LabsInput")}
              <span>{t("v9AppSample")}</span>
            </p>
            {LAB_LINES.map((line) => (
              <p key={line} className="labs-line">
                {t(line)}
              </p>
            ))}
            <span className="labs-theme act-pixel">{t("v9LabsTheme")}</span>
          </article>
          <article className="labs-quest">
            <img
              className="labs-scroll"
              src="/art/v9/scenes/nimbo-scroll.webp"
              width={256}
              height={256}
              alt=""
              loading="lazy"
            />
            <p className="labs-label act-pixel">{t("v9LabsQuest")}</p>
            <h3 className="labs-quest-title">{t("v9LabsQuestTitle")}</h3>
            <ol className="labs-tasks">
              {TASKS.map((task) => (
                <li key={task} className="labs-task">
                  <span>{t(task)}</span>
                  <b className="act-pixel">+XP</b>
                </li>
              ))}
            </ol>
          </article>
        </div>
        <a className="act-secondary labs-cta" href={appLink("/lab")} data-cursor="pointer">
          <span>{t("v9LabsCta")}</span>
          <PixelArrow />
        </a>
      </div>
    </section>
  );
}
