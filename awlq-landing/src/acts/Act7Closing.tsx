import { useCallback, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useI18n } from "../i18n";
import { appLink, type Certification, type LandingStats } from "../services/landing-api";
import { PixelArrow } from "./shared/CtaButton";
import { Icon, type IconName } from "./shared/Sprite";
import { useActProgress } from "./shared/useActProgress";

// Lâmpadas do varal de dusk-cafe.webp (centro, em % da arte), da esquerda para a direita.
const BULBS = [
  [28.9, 37.4],
  [34.6, 40],
  [40.5, 41.6],
  [47.4, 42.6],
  [53.3, 41.7],
  [58.5, 40.7],
  [63.7, 38.9],
  [68.2, 36.3],
] as const;
// Brilhos fixos da arte que "esquentam": janela do café, luminárias internas e lanterna.
const GLOWS = [
  [11.5, 42, 15],
  [8.3, 31, 7],
  [13.8, 35.5, 6],
  [23.3, 40, 7],
] as const;
const STEAM = [
  [43.7, 53.8],
  [55.2, 53.8],
] as const;
const STARS = [
  [31.5, 1.7],
  [28, 7.4],
  [73.2, 6.3],
  [97.4, 3.3],
  [83.9, 11.2],
  [45, 9],
  [60, 4],
  [90, 18],
] as const;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Ato 7 — fechamento no café ao entardecer. Uma frase, um botão. Com a rolagem o varal acende
 * lâmpada por lâmpada e a janela do café esquenta; o ponteiro move a cena de leve e acorda o gato.
 */
// A primeira quest de quem chega: passos reais do app, marcados conforme o varal acende.
const QUEST: { icon: IconName; label: "v9Quest1" | "v9Quest2" | "v9Quest3" }[] = [
  { icon: "portal", label: "v9Quest1" },
  { icon: "lightning", label: "v9Quest2" },
  { icon: "achievements", label: "v9Quest3" },
];

export function Act7Closing({
  stats,
  certifications,
}: {
  stats?: LandingStats;
  certifications: Certification[];
}) {
  const { t, number } = useI18n();
  const track = useRef<HTMLElement>(null);
  const [purr, setPurr] = useState(false);
  const [goal, setGoal] = useState<string>();
  const goals = certifications.slice(0, 8);

  const onProgress = useCallback((progress: number) => {
    const node = track.current;
    if (!node) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const light = still ? 1 : clamp((progress - 0.08) / 0.6);
    node.style.setProperty("--warm", light.toFixed(3));
    const lit = Math.round(light * BULBS.length);
    node.querySelectorAll<HTMLElement>(".act7-bulb").forEach((bulb, index) => {
      bulb.dataset.on = String(index < lit);
    });
    node.dataset.lit = String(light >= 1);
    const done = Math.floor(light * QUEST.length + 0.15);
    node.querySelectorAll<HTMLElement>(".act7-quest li").forEach((step, index) => {
      step.dataset.done = String(index < done);
    });
  }, []);
  useActProgress(track, onProgress);

  // parallax leve: a cena acompanha o ponteiro (só mouse; respeita movimento reduzido via CSS)
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--px",
      ((event.clientX - box.left) / box.width - 0.5).toFixed(3),
    );
    event.currentTarget.style.setProperty(
      "--py",
      ((event.clientY - box.top) / box.height - 0.5).toFixed(3),
    );
  };

  return (
    <>
      <section
        ref={track}
        id="partida"
        className="act act7"
        data-act="7"
        data-nav="dark"
        aria-labelledby="partida-title"
      >
        <div className="act-stage act7-stage" onPointerMove={onMove}>
          <div className="act7-scene">
            <img
              src="/art/v9/scenes/dusk-cafe.webp"
              width={2752}
              height={1536}
              alt=""
              loading="lazy"
              decoding="async"
            />
            {GLOWS.map(([x, y, size], index) => (
              <i
                key={`g${index}`}
                className="act7-glow"
                style={{ left: `${x}%`, top: `${y}%`, "--size": `${size}%` } as CSSProperties}
              />
            ))}
            {BULBS.map(([x, y], index) => (
              <i
                key={`b${index}`}
                className="act7-bulb"
                style={{ left: `${x}%`, top: `${y}%`, "--i": index } as CSSProperties}
              />
            ))}
            {STEAM.map(([x, y], index) => (
              <span
                key={`s${index}`}
                className="act7-steam"
                style={{ left: `${x}%`, top: `${y}%`, "--i": index } as CSSProperties}
              >
                <i />
                <i />
                <i />
              </span>
            ))}
            {STARS.map(([x, y], index) => (
              <i
                key={`t${index}`}
                className="act7-star"
                style={{ left: `${x}%`, top: `${y}%`, "--i": index } as CSSProperties}
              />
            ))}
            {/* gato dormindo na arte: passar o ponteiro faz ele ronronar */}
            <button
              type="button"
              className="act7-cat"
              data-purr={purr}
              aria-label={t("v9CatLabel")}
              onPointerEnter={() => setPurr(true)}
              onPointerLeave={() => setPurr(false)}
              onFocus={() => setPurr(true)}
              onBlur={() => setPurr(false)}
            >
              <span className="act7-purr act-pixel" aria-hidden="true">
                {t("v9CatPurr")}
              </span>
            </button>
          </div>
          <div className="act7-copy">
            <p className="act-tag act-pixel">{t("v9ClosingTag")}</p>
            <h2 id="partida-title" className="act7-title">
              {t("v9ClosingTitle")}
            </h2>
            <p className="act7-lede">{t("v9ClosingLede")}</p>
            {goals.length > 0 && (
              <fieldset className="act7-goals">
                <legend>{t("v9GoalLegend")}</legend>
                <div>
                  {goals.map((cert) => (
                    <button
                      key={cert.code}
                      type="button"
                      className="act-pixel"
                      aria-pressed={goal === cert.code}
                      title={cert.name}
                      onClick={() => setGoal(goal === cert.code ? undefined : cert.code)}
                    >
                      {cert.code}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="act7-ctas">
              <a
                className="act-cta act-pixel act7-start"
                data-variant="hero"
                href={appLink("/register")}
                data-cursor="pointer"
              >
                <span className="act-cta-label" key={goal ?? "free"}>
                  {goal ? t("v9StartGoal", { n: goal }) : t("v9Start")}
                </span>
                <PixelArrow />
              </a>
              <a
                className="act-secondary act7-login"
                href={appLink("/login")}
                data-cursor="pointer"
              >
                <span>{t("login")}</span>
                <PixelArrow />
              </a>
            </div>
            <p className="act7-micro">{t("finalMicrocopy")}</p>
          </div>
          <div className="act7-bar">
            <ol className="act7-quest" aria-label={t("v9QuestLabel")}>
              {QUEST.map((step, index) => (
                <li key={step.label}>
                  <span className="act7-quest-icon">
                    <Icon name={step.icon} size={28} />
                  </span>
                  <span>
                    <b className="act-pixel">{index + 1}</b> {t(step.label)}
                  </span>
                </li>
              ))}
            </ol>
            {stats && (
              <ul className="act7-facts" aria-label={t("v9NumbersTag")}>
                <li>
                  <Icon name="questions" size={24} />
                  <strong>{number.format(stats.questions)}</strong> {t("v9NumQuestions")}
                </li>
                <li>
                  <Icon name="mock-exams" size={24} />
                  <strong>{number.format(stats.simulados)}</strong> {t("v9NumExams")}
                </li>
                <li>
                  <Icon name="certifications" size={24} />
                  <strong>{number.format(stats.certifications)}</strong> {t("v9NumCerts")}
                </li>
              </ul>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
