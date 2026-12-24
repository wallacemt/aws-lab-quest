import { useCallback, useRef, type CSSProperties } from "react";
import { useI18n, type Message } from "../i18n";
import { appLink, type LandingLevel } from "../services/landing-api";
import { PixelArrow } from "./shared/CtaButton";
import { Icon, Nimbo, type IconName } from "./shared/Sprite";
import { useActProgress } from "./shared/useActProgress";

const phases = [
  {
    key: "study",
    scene: "library-hall",
    icon: "library",
    path: "/simulado",
    pose: "think",
    tag: "v9AppStudyTag",
    title: "v9AppStudyTitle",
    cta: "v9AppStudyCta",
  },
  {
    key: "compete",
    scene: "arena-day",
    icon: "arena",
    path: "/arena",
    pose: "point",
    tag: "v9AppCompeteTag",
    title: "v9AppCompeteTitle",
    cta: "v9AppCompeteCta",
  },
  {
    key: "evolve",
    scene: "podium-plaza",
    icon: "ranking",
    path: "/leaderboard",
    pose: "trophy",
    tag: "v9AppEvolveTag",
    title: "v9AppEvolveTitle",
    cta: "v9AppEvolveCta",
  },
] satisfies {
  key: string;
  scene: string;
  icon: IconName;
  pose: "think" | "point" | "trophy";
  path: string;
  tag: Message;
  title: Message;
  cta: Message;
}[];

const options = ["v9AppOptA", "v9AppOptB", "v9AppOptC", "v9AppOptD"] satisfies Message[];
const CORRECT = 1;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Ato 4 — o app em ação. Palco fixo com 3 fases (Estudar / Competir / Evoluir): a cena troca por
 * crossfade e o painel mostra a mecânica real do app sendo jogada pelo próprio scroll.
 * ponytail: as demos são ilustrativas (marcadas "Exemplo"); nenhum número inventado.
 */
export function Act4App({ levels }: { levels: LandingLevel[] }) {
  const { t } = useI18n();
  const track = useRef<HTMLElement>(null);
  const [from, to] = [...levels].sort((a, b) => a.number - b.number);

  const onProgress = useCallback((progress: number) => {
    const node = track.current;
    if (!node) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scaled = progress * phases.length;
    const active = Math.min(phases.length - 1, Math.floor(scaled));
    node.dataset.phase = String(active);
    node.querySelectorAll<HTMLElement>(".act4-scene").forEach((scene, index) => {
      // Crossfade: a próxima cena surge por cima nos últimos 15% da fase anterior.
      scene.style.opacity =
        still || index === 0 ? "1" : String(clamp((scaled - index + 0.15) / 0.15));
      // Ken Burns: cada cena aproxima devagar enquanto é a fase ativa.
      scene.style.scale = still
        ? "1"
        : (1.08 - clamp((scaled - index + 0.15) / 1.15) * 0.08).toFixed(4);
    });
    node.querySelectorAll<HTMLElement>(".act4-panel").forEach((panel, index) => {
      const local = still ? 1 : clamp(scaled - index);
      const enter = clamp(local / 0.14),
        leave = index === phases.length - 1 ? 0 : clamp((local - 0.86) / 0.14);
      panel.style.opacity = still ? "1" : String(enter * (1 - leave));
      panel.style.translate = still ? "0" : `0 ${(1 - enter) * 28 - leave * 28}px`;
      const play = clamp((local - 0.1) / 0.6);
      panel.style.setProperty("--local", play.toFixed(3));
      panel.dataset.done = String(local > 0.62);
      // Coreografia: o "cursor" varre as opções, e cada golpe na arena sacode a cena.
      const step = String(Math.min(3, Math.floor(play * 4)));
      if (
        panel.dataset.step !== step &&
        index === 1 &&
        !still &&
        panel.dataset.step !== undefined
      ) {
        for (const el of [panel, node.querySelectorAll(".act4-scene")[1]]) {
          el?.classList.remove("is-hit");
          void (el as HTMLElement | undefined)?.offsetWidth;
          el?.classList.add("is-hit");
        }
      }
      panel.dataset.step = step;
      panel.toggleAttribute("inert", !still && index !== active);
    });
  }, []);
  useActProgress(track, onProgress);

  return (
    <section
      ref={track}
      id="app"
      className="act act4"
      data-act="4"
      data-nav="light"
      aria-labelledby="app-title"
    >
      <div className="act-stage act4-stage">
        {phases.map((phase, index) => (
          <img
            key={phase.key}
            className="act4-scene"
            src={`/art/v9/scenes/${phase.scene}.webp`}
            width={2752}
            height={1536}
            alt=""
            loading={index ? "lazy" : "eager"}
            decoding="async"
          />
        ))}
        <header className="act4-head">
          <p className="act-tag act-pixel">{t("v9AppTag")}</p>
          <h2 id="app-title" className="act4-title">
            {t("v9AppTitle")}
          </h2>
          <ol className="act4-tabs" aria-hidden="true">
            {phases.map((phase) => (
              <li key={phase.key}>
                <Icon name={phase.icon} size={24} />
                {t(phase.tag)}
              </li>
            ))}
          </ol>
        </header>
        <ol className="act4-panels">
          {phases.map((phase) => (
            <li key={phase.key} className={`act4-panel act4-${phase.key}`}>
              <Nimbo pose={phase.pose} size={72} />
              <p className="act4-panel-tag act-pixel">
                {t(phase.tag)}
                <span>{t("v9AppSample")}</span>
              </p>
              <h3 className="act4-panel-title">{t(phase.title)}</h3>
              <div className="act4-demo" aria-hidden="true">
                {phase.key === "study" && (
                  <>
                    <p className="act4-q">{t("v9AppQuestion")}</p>
                    <ul className="act4-options">
                      {options.map((option, index) => (
                        <li key={option} data-correct={index === CORRECT || undefined}>
                          {t(option)}
                        </li>
                      ))}
                    </ul>
                    <span className="act4-xp act-pixel">{t("v9XpChip")}</span>
                  </>
                )}
                {phase.key === "compete" && (
                  <>
                    <p className="act4-boss act-pixel">
                      {t("v9AppBoss")}
                      <span>HP</span>
                    </p>
                    <span className="act4-bar act4-hp">
                      <i />
                    </span>
                    <span className="act4-dmg act-pixel">-22</span>
                    <p className="act4-combo">{t("v9AppCombo")}</p>
                  </>
                )}
                {phase.key === "evolve" && (
                  <>
                    {from && to && (
                      <p className="act4-levels act-pixel">
                        <span>{from.name}</span>
                        <span>{to.name}</span>
                      </p>
                    )}
                    <span className="act4-bar act4-xpbar">
                      <i />
                    </span>
                    <p className="act4-up act-pixel">{t("v9AppLevelUp")}</p>
                    <span className="act4-confetti">
                      {Array.from({ length: 10 }, (_, i) => (
                        <i key={i} style={{ "--i": i } as CSSProperties} />
                      ))}
                    </span>
                  </>
                )}
              </div>
              <a className="act-secondary" href={appLink(phase.path)} data-cursor="pointer">
                <span>{t(phase.cta)}</span>
                <PixelArrow />
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
