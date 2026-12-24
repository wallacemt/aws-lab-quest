import { useCallback, useRef, useState } from "react";
import { useI18n, type Message } from "../i18n";
import { appLink, type Certification, type LandingStats } from "../services/landing-api";
import { CountUp } from "./shared/CountUp";
import { PixelArrow } from "./shared/CtaButton";
import { Icon, type IconName } from "./shared/Sprite";
import { useActProgress, type ActProgress } from "./shared/useActProgress";

const metrics = [
  {
    key: "questions",
    icon: "questions",
    label: "v9NumQuestions",
    cta: "v9NumQuestionsCta",
    path: "/kc",
  },
  {
    key: "simulados",
    icon: "mock-exams",
    label: "v9NumExams",
    cta: "v9NumExamsCta",
    path: "/simulado",
  },
  {
    key: "users",
    icon: "players",
    label: "v9NumPlayers",
    cta: "v9NumPlayersCta",
    path: "/leaderboard",
  },
  {
    key: "certifications",
    icon: "certifications",
    label: "v9NumCerts",
    cta: "v9NumCertsCta",
    path: "/trilhas",
  },
] satisfies {
  key: keyof LandingStats;
  icon: IconName;
  label: Message;
  cta: Message;
  path: string;
}[];

const ease = (value: number) => 1 - (1 - value) ** 3;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Ato 3 — números reais, um por vez. Palco fixo no céu do meio-dia; cada fase conta de 0 até o
 * valor da API e entrega o link da área do app que o número mede.
 */
export function Act3Numbers({
  stats,
  certifications,
}: {
  stats: LandingStats;
  certifications: Certification[];
}) {
  const { t, lang } = useI18n();
  const track = useRef<HTMLElement>(null);
  const [counters] = useState(() => metrics.map(() => ({ current: null as ActProgress | null })));

  const onProgress = useCallback(
    (progress: number) => {
      const node = track.current;
      if (!node) return;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const scaled = progress * metrics.length;
      const active = Math.min(metrics.length - 1, Math.floor(scaled));
      node.style.setProperty("--act-p", progress.toFixed(3));
      node.dataset.phase = String(active);
      node.querySelectorAll<HTMLElement>(".act3-metric").forEach((metric, index) => {
        // Visível na própria fase; entra subindo e sai subindo (sem corte seco).
        const local = scaled - index;
        const enter = clamp(local / 0.18),
          leave = index === metrics.length - 1 ? 0 : clamp((local - 0.82) / 0.18);
        metric.style.opacity = still ? "1" : String(enter * (1 - leave));
        metric.style.translate = still ? "0" : `0 ${(1 - enter) * 32 - leave * 32}px`;
        metric.toggleAttribute("inert", !still && index !== active);
        counters[index].current?.(still ? 1 : ease(clamp(local / 0.55)));
      });
    },
    [counters],
  );
  useActProgress(track, onProgress);

  return (
    <section
      ref={track}
      id="numeros"
      className="act act3"
      data-act="3"
      data-nav="light"
      aria-labelledby="numeros-title"
    >
      <div className="act-stage act3-stage">
        <img
          className="act3-sky"
          src="/art/v9/scenes/cloud-day.webp"
          width={2752}
          height={1536}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <header className="act3-head">
          <p className="act-tag act-pixel">{t("v9NumbersTag")}</p>
          <h2 id="numeros-title" className="act3-title">
            {t("v9NumbersTitle")}
          </h2>
        </header>
        <ol className="act3-metrics">
          {metrics.map((metric, index) => (
            <li key={metric.key} className="act3-metric">
              <Icon name={metric.icon} size={72} />
              <p className="act3-value act-pixel">
                <CountUp value={stats[metric.key]} locale={lang} progressRef={counters[index]} />
              </p>
              <p className="act3-label">{t(metric.label)}</p>
              {metric.key === "certifications" && certifications.length > 0 && (
                <ul className="act3-certs" aria-label={t(metric.label)}>
                  {certifications.slice(0, 10).map((cert) => (
                    <li key={cert.code} className="act-pixel" title={cert.name}>
                      {cert.code}
                    </li>
                  ))}
                </ul>
              )}
              <a className="act-secondary" href={appLink(metric.path)} data-cursor="pointer">
                <span>{t(metric.cta)}</span>
                <PixelArrow />
              </a>
            </li>
          ))}
        </ol>
        <footer className="act3-foot">
          <ol className="act3-steps" aria-hidden="true">
            {metrics.map((metric) => (
              <li key={metric.key} />
            ))}
          </ol>
          <p className="act3-live">
            <span aria-hidden="true" />
            {t("v9NumbersLive")}
          </p>
        </footer>
      </div>
    </section>
  );
}
