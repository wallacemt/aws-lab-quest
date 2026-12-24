import { useCallback, useRef, type CSSProperties } from "react";
import { useI18n, type Message } from "../i18n";
import { levelName, localizeAchievement } from "../i18n/catalog";
import { appLink, type LandingAchievement, type LandingLevel } from "../services/landing-api";
import { PixelArrow } from "./shared/CtaButton";
import { Icon, Nimbo } from "./shared/Sprite";
import { useActProgress } from "./shared/useActProgress";

// As artes locais transparentes são a fonte visual estável para as medalhas V5.
const localBadges = new Set([
  "arquiteto_de_fluxo",
  "estudioso_incansavel",
  "explorador_de_trilhas",
  "guerreiro_da_arena",
  "habito_de_ouro",
  "memoria_de_aco",
  "mestre_do_gap",
  "aws_legend",
  "consistency_20_sessions",
  "first_lab",
  "first_real_cert",
  "knowledge_hunter_10",
  "lab_master_10",
  "lab_master_25",
  "perfect_kc",
  "simulado_aprovado",
  "simulado_veterano_5",
  "streak_3_days",
  "weekly_champion",
  "xp_2000",
  "xp_500",
]);
const remote = (url: string | null) => url && (/^https?:\/\//i.test(url) ? url : appLink(url));
const badgeImage = (code: string, url: string | null) =>
  localBadges.has(code) ? `/art/v5/achievements/512/${encodeURIComponent(code)}.png` : remote(url);
const levelImage = (level: LandingLevel) =>
  level.number >= 1 && level.number <= 6
    ? `/art/v5/levels/512/level-${level.number}.webp`
    : remote(level.imageUrl);

// ponytail: formata códigos crus (snake_case) e devolve acentos que a API manda sem (só pt-BR).
const ptAccents: Record<string, string> = {
  incansavel: "incansável",
  acao: "ação",
  certificacao: "certificação",
  sessoes: "sessões",
  memoria: "memória",
  aco: "aço",
};
const pretty = (name: string) =>
  /^[a-z0-9_]+$/.test(name)
    ? name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : name;
const accents = (text: string) =>
  text.replace(/\p{L}+/gu, (word) => {
    const fix = ptAccents[word.toLowerCase()];
    return !fix
      ? word
      : word[0] !== word[0].toLowerCase()
        ? fix[0].toUpperCase() + fix.slice(1)
        : fix;
  });
const rank: Record<string, number> = { legendary: 4, epic: 3, rare: 2, uncommon: 1, common: 0 };
const rarities = ["common", "uncommon", "rare", "epic", "legendary"];

// Centros dos 12 nichos de trophy-wall.webp (grade 4×3, em % da arte).
const NICHE_X = [27.3, 42.2, 57.4, 72.7];
const NICHE_Y = [24.1, 46.2, 68.4];
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Ato 5 — progressão. Primeiro o Nimbo sobe a escada dos níveis reais; depois as conquistas reais
 * acendem uma a uma nos nichos do mural, e a legenda conta qual acabou de ser desbloqueada.
 */
export function Act5Progress({
  levels,
  achievements,
}: {
  levels: LandingLevel[];
  achievements: LandingAchievement[];
}) {
  const { t, lang, number } = useI18n();
  const track = useRef<HTMLElement>(null);
  const steps = [...levels].sort((a, b) => a.number - b.number);
  const badges = [...achievements]
    .sort((a, b) => (rank[b.rarity] ?? 0) - (rank[a.rarity] ?? 0))
    .slice(0, 12)
    .map((entry) => {
      const item = localizeAchievement(entry, lang);
      const fix = (text: string) => (lang === "pt-BR" ? accents(text) : text);
      return {
        ...item,
        name: fix(pretty(item.name)),
        description: fix(item.description),
        image: badgeImage(item.code, item.imageUrl),
      };
    });

  const onProgress = useCallback(
    (progress: number) => {
      const node = track.current;
      if (!node) return;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const climb = still ? 1 : clamp(progress / 0.42);
      const lit = still ? 1 : clamp((progress - 0.4) / 0.52);
      node.style.setProperty("--climb", climb.toFixed(3));
      const level = Math.round(climb * Math.max(0, steps.length - 1));
      node.querySelectorAll<HTMLElement>(".act5-step").forEach((step, index) => {
        step.dataset.on = String(index <= level);
      });
      node.querySelectorAll<HTMLElement>(".act5-level-caption").forEach((caption, index) => {
        caption.hidden = index !== level;
      });
      node.dataset.walking = String(!still && climb > 0 && climb < 1);
      const count = Math.floor(lit * badges.length + (lit > 0 ? 0.5 : 0));
      node.querySelectorAll<HTMLElement>(".act5-niche").forEach((niche, index) => {
        niche.dataset.on = String(index < count);
      });
      node.querySelectorAll<HTMLElement>(".act5-badge-caption").forEach((caption, index) => {
        caption.hidden = index !== count - 1;
      });
      node.dataset.stage = count > 0 ? "wall" : "climb";
    },
    [steps.length, badges.length],
  );
  useActProgress(track, onProgress, steps.length > 0 || badges.length > 0);

  if (!steps.length && !badges.length) return null;
  const rarity = (value: string) => (rarities.includes(value) ? t(value as Message) : value);
  const range = (level: LandingLevel) =>
    level.max === null
      ? t("atLeast", { n: number.format(level.min) })
      : t("range", { n: number.format(level.min), max: number.format(level.max) });

  return (
    <section
      ref={track}
      id="progressao"
      className="act act5"
      data-act="5"
      data-nav="light"
      aria-labelledby="progressao-title"
    >
      <div className="act-stage act5-stage">
        <div className="act5-copy">
          <p className="act-tag act-pixel">{t("v9ProgressTag")}</p>
          <h2 id="progressao-title" className="act5-title">
            {t("v9ProgressTitle")}
          </h2>
          {steps.length > 0 && (
            <div className="act5-climb">
              <ol className="act5-stairs" style={{ "--steps": steps.length } as CSSProperties}>
                {steps.map((level, index) => (
                  <li
                    key={level.number}
                    className="act5-step"
                    data-tone={level.tone}
                    style={{ "--i": index } as CSSProperties}
                  >
                    {levelImage(level) && (
                      <img
                        src={levelImage(level) ?? ""}
                        alt=""
                        width={40}
                        height={40}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <span className="act-pixel">{number.format(level.number)}</span>
                  </li>
                ))}
              </ol>
              <span className="act5-walker">
                <Nimbo pose="idle" size={56} walking />
              </span>
              <div className="act5-captions" aria-live="off">
                {steps.map((level, index) => (
                  <p key={level.number} className="act5-level-caption" hidden={index !== 0}>
                    <strong>
                      {t("level", { n: number.format(level.number) })} ·{" "}
                      {levelName(level.name, lang)}
                    </strong>
                    <span>{range(level)}</span>
                  </p>
                ))}
              </div>
            </div>
          )}
          <div className="act5-ctas">
            <a className="act-secondary" href={appLink("/achievements")} data-cursor="pointer">
              <span>{t("v9ProgressCta")}</span>
              <PixelArrow />
            </a>
            <a className="act-secondary" href={appLink("/jornada")} data-cursor="pointer">
              <span>{t("v9ProgressCta2")}</span>
              <PixelArrow />
            </a>
          </div>
        </div>
        <figure className="act5-wall">
          <img
            className="act5-wall-art"
            src="/art/v9/scenes/trophy-wall.webp"
            width={2752}
            height={1536}
            alt=""
            loading="lazy"
            decoding="async"
          />
          <ul className="act5-niches" aria-label={t("achievements")}>
            {badges.map((badge, index) => (
              <li
                key={badge.code}
                className="act5-niche"
                data-rarity={badge.rarity}
                style={
                  {
                    left: `${NICHE_X[index % 4]}%`,
                    top: `${NICHE_Y[Math.floor(index / 4)]}%`,
                    "--i": index,
                  } as CSSProperties
                }
                title={`${badge.name} — ${badge.description}`}
              >
                {badge.image ? (
                  <img
                    src={badge.image}
                    alt={badge.name}
                    width={128}
                    height={128}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span role="img" aria-label={badge.name}>
                    <Icon name="achievements" size={64} />
                  </span>
                )}
              </li>
            ))}
          </ul>
          <figcaption className="act5-badge-captions">
            {badges.map((badge) => (
              <p key={badge.code} className="act5-badge-caption" hidden>
                <span className="act-pixel" data-rarity={badge.rarity}>
                  {t("v9Unlocked")} · {rarity(badge.rarity)}
                </span>
                <strong>{badge.name}</strong>
                <span>{badge.description}</span>
              </p>
            ))}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
