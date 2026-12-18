import { useI18n, type Message } from "../i18n";

// As artes locais transparentes são a fonte visual estável para as medalhas V5.
const v5AchievementCodes = new Set([
  "arquiteto_de_fluxo", "estudioso_incansavel", "explorador_de_trilhas", "guerreiro_da_arena",
  "habito_de_ouro", "memoria_de_aco", "mestre_do_gap",
  "aws_legend", "consistency_20_sessions", "first_lab", "first_real_cert", "knowledge_hunter_10",
  "lab_master_10", "lab_master_25", "perfect_kc", "simulado_aprovado", "simulado_veterano_5",
  "streak_3_days", "weekly_champion", "xp_2000", "xp_500",
]);
function achievementImage(code: string, imageUrl: string | null | undefined) {
  return v5AchievementCodes.has(code)
    ? `/art/v5/achievements/512/${encodeURIComponent(code)}.png`
    : imageUrl;
}
import { levelName, localizeAchievement } from "../i18n/catalog";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArtImage, Art, Sprite } from "../components/art";
import { appLink, type Certification, type LandingAchievement, type LandingLevel, type LandingRelease } from "../services/landing-api";

// ponytail: o código de prova nunca tem Ç; normaliza dados que vierem com o caractere por engano
const displayCode = (code: string) => code.replace(/Ç/g, "C");

export function CertificationBadge({ certification, className }: { certification: Certification; className?: string }) {
  const { t } = useI18n();
  const [failedUrl, setFailedUrl] = useState<string>();
  const badge = certification.badgeImageUrl;
  const url = badge && (/^https?:\/\//i.test(badge) ? badge : /^\/(?![/\\])/.test(badge) ? appLink(badge) : null);
  const realBadge = Boolean(url && url !== failedUrl);
  return (
    <span className={`cert-badge ${className ?? ""}`}>
      <Art name={realBadge ? "certs/frame-gold" : "certs/frame-locked"} width={256} height={256} />
      {realBadge && url && <ArtImage className="cert-real" src={url} alt={t("certBadge", { name: certification.name })} width={128} height={128}
        referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} />}
      {!realBadge && <span className="cert-code-placeholder" aria-hidden="true">{displayCode(certification.code)}</span>}
    </span>
  );
}

export function Certifications({ items, selected, onSelect }: {
  items: Certification[]; selected?: Certification; onSelect: (code: string) => void;
}) {
  const { t } = useI18n();
  const rail = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [loop, setLoop] = useState(false);

  useEffect(() => {
    const viewport = rail.current;
    const cards = list.current;
    if (!viewport || !cards) return;
    const observer = new ResizeObserver(() => setLoop(cards.offsetWidth > viewport.clientWidth + 8));
    observer.observe(viewport);
    observer.observe(cards);
    return () => observer.disconnect();
  }, [items]);

  return (
    <div className="shell chapter-body cert-section">
      <p className="pixel-label readable-label">{t("certLabel")}</p>
      <p className="lede">{t("certDesc")}</p>
      {!items.length ? <p>{t("certEmpty")}</p> : <div className="cert-display">
        <div className={`cert-marquee${loop ? " is-looping" : ""}`} ref={rail}
          role="region" aria-label={t("certificacoes")}>
          <div className="cert-track" style={{ "--cert-duration": `${Math.max(30, items.length * 6)}s` } as CSSProperties}>
            {(loop ? [0, 1] : [0]).map((copy) => <ul key={copy} className="cert-grid" ref={!copy ? list : undefined} aria-hidden={copy ? true : undefined}>
              {items.map((item) => <li key={item.code}>
                <button type="button" className="cert-card pixel-frame" data-cursor="pointer" aria-pressed={selected?.code === item.code}
                  tabIndex={copy ? -1 : undefined} onClick={() => onSelect(item.code)}>
                  <CertificationBadge certification={item} />
                  <span className="cert-code pixel-label">{displayCode(item.code)}</span>
                  <strong>{item.name}</strong>
                  <span>{["foundational", "associate", "professional", "specialty"].includes(item.examLevel.toLowerCase())
                    ? t(item.examLevel.toLowerCase() as Message) : item.examLevel}</span>
                </button>
              </li>)}
            </ul>)}
          </div>
        </div>
      </div>}
    </div>
  );
}

export function Levels({ items }: { items: LandingLevel[] }) {
  const { t, number, lang } = useI18n();
  if (!items.length) return null;
  return (
    <section className="section level-section" aria-labelledby="levels-title" id="niveis">
      <div className="shell">
        <div className="section-heading"><Sprite name="levels/xp-orb" width={64} columns={4} duration={400} className="section-emblem" />
          <h2 id="levels-title">{t("levels")}</h2></div>
        <p className="lede">{t("levelsDesc")}</p>
      </div>
      <div className="levels-stage">
        <Art className="levels-stairs" name="levels/stairs" width={2000} height={700} />
        <ol className="levels-grid">
          {items.map((level) => {
            const image = level.number >= 1 && level.number <= 6
              ? `/art/v5/levels/512/level-${level.number}.png`
              : level.imageUrl && (/^https?:\/\//i.test(level.imageUrl) ? level.imageUrl : appLink(level.imageUrl));
            const range = level.max === null ? t("atLeast", { n: number.format(level.min) }) : t("range", { n: number.format(level.min), max: number.format(level.max) });
            return <li className="level-portal" key={level.number} data-tone={level.tone} tabIndex={0} aria-describedby={`level-tip-${level.number}`}>
              <span className="level-medal">
                {image && <ArtImage src={image} alt="" width={112} height={112} loading="lazy" decoding="async" referrerPolicy="no-referrer" />}
              </span>
              <span className="level-tip" role="tooltip" id={`level-tip-${level.number}`}><strong>{levelName(level.name, lang)}</strong><span>{range}</span>{level.description && <span>{level.description}</span>}</span>
              <p className="pixel-label">{t("level", { n: number.format(level.number) })}</p><h3>{levelName(level.name, lang)}</h3>
              <p>{range}</p>
            </li>;
          })}
        </ol>
      </div>
    </section>
  );
}

// ponytail: formata códigos crus (snake_case) quando a API não manda nome legível
function displayName(name: string) {
  return /^[a-z0-9_]+$/.test(name) ? name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : name;
}

// ponytail: dicionário mínimo para palavras comuns que a API manda sem acento (só pt-BR)
const ptAccents: Record<string, string> = {
  incansavel: "incansável", acao: "ação", certificacao: "certificação", sessoes: "sessões", memoria: "memória", aco: "aço",
};
function restoreAccents(text: string) {
  return text.replace(/\p{L}+/gu, (word) => {
    const fix = ptAccents[word.toLowerCase()];
    if (!fix) return word;
    return word[0] !== word[0].toLowerCase() ? fix[0].toUpperCase() + fix.slice(1) : fix;
  });
}

// ponytail: centros fixos dos encaixes da estante (colunas e linhas em % da arte)
const SHELF_X = [27, 42, 57, 72];
const SHELF_Y = [33, 55, 77];

export function Achievements({ items }: { items: LandingAchievement[] }) {
  const { t, lang } = useI18n();
  const [active, setActive] = useState<string>();
  const [hovered, setHovered] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  if (!items.length) return null;
  const ranked = [...items].sort((a, b) => {
    const rank = { legendary: 4, epic: 3, rare: 2, uncommon: 1, common: 0 } as Record<string, number>;
    return (rank[b.rarity] ?? 0) - (rank[a.rarity] ?? 0);
  });
  const fixed = (entry: LandingAchievement) => {
    const item = localizeAchievement(entry, lang);
    const name = displayName(item.name);
    return { ...item, name: lang === "pt-BR" ? restoreAccents(name) : name,
      description: lang === "pt-BR" ? restoreAccents(item.description) : item.description };
  };
  const rarityLabel = (rarity: string) => ["common", "uncommon", "rare", "epic", "legendary"].includes(rarity) ? t(rarity as Message) : rarity;
  const shelf = ranked.slice(0, 12);
  const shown = expanded ? ranked : ranked.slice(0, 8);
  return (
    <section className="section achievements-section" aria-labelledby="achievements-title" id="conquistas">
      <div className="shell">
        <h2 id="achievements-title">{t("achievements")}</h2>
        <p className="lede">{t("achievementsDesc")}</p>
        <div className="achievement-display">
          <div className="achievement-shelf">
            <div className="achievement-shelf-art">
              <Art name="achievements/shelf" width={1600} height={900} />
              <ul className="shelf-slots">
                {shelf.map((entry, index) => {
                  const item = fixed(entry);
                  const reveal = hovered === item.code || active === item.code;
                  const image = achievementImage(item.code, item.imageUrl);
                  const style = { "--slot-x": `${SHELF_X[index % 4]}%`, "--slot-y": `${SHELF_Y[Math.floor(index / 4)]}%` } as CSSProperties;
                  return <li key={item.code} style={style}>
                    <button type="button" className={`shelf-slot${reveal ? " is-revealed" : ""}`} aria-pressed={active === item.code}
                      aria-label={`${item.name}, ${rarityLabel(item.rarity)}`} data-cursor="pointer"
                      onPointerEnter={() => setHovered(item.code)} onPointerLeave={() => setHovered(undefined)}
                      onFocus={() => setHovered(item.code)} onBlur={() => setHovered(undefined)}
                      onClick={() => setActive(active === item.code ? undefined : item.code)}>
                      {image ? <ArtImage className="shelf-achievement-image" width={512} height={512} src={image} alt="" loading="lazy" decoding="async" />
                        : <Art name={`achievements/badge-${reveal ? "star" : "locked"}`} width={96} height={96} />}
                      <span className="shelf-tip" aria-hidden="true"><strong>{item.name}</strong>
                        <span className="rarity" data-rarity={item.rarity}>{rarityLabel(item.rarity)}</span><span>{item.description}</span></span>
                    </button>
                  </li>;
                })}
              </ul>
            </div>
          </div>
          <ul className="achievement-grid">
            {shown.map((entry) => {
              const item = fixed(entry);
              const reveal = hovered === item.code || active === item.code;
              const image = achievementImage(item.code, item.imageUrl);
              return <li key={item.code}>
                <button className="achievement-card pixel-frame" type="button" aria-pressed={active === item.code} data-cursor="pointer"
                  onPointerEnter={() => setHovered(item.code)} onPointerLeave={() => setHovered(undefined)}
                  onFocus={() => setHovered(item.code)} onBlur={() => setHovered(undefined)}
                  onClick={() => setActive(active === item.code ? undefined : item.code)}>
                  <span className="achievement-medal" data-rarity={item.rarity}>
                    {image ? <ArtImage className={`achievement-api-image${reveal ? " is-revealed" : ""}`} src={image} alt="" width={96} height={96} loading="lazy" decoding="async" /> : <Art name={`achievements/badge-${reveal ? "star" : "locked"}`} className="is-revealed" width={96} height={96} />}
                    {reveal && <Sprite name="achievements/unlock-burst" width={128} columns={6} duration={600} once className="unlock-burst" eager />}
                  </span>
                  <span className="achievement-details"><strong>{item.name}</strong><span>{item.description}</span>
                    <span className="rarity" data-rarity={item.rarity}>{rarityLabel(item.rarity)}</span></span>
                </button>
              </li>;
            })}
          </ul>
        </div>
        {ranked.length > 8 && <button type="button" className="pixel-button pixel-button-ghost achievement-more" aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}>{expanded ? t("seeLess") : t("seeAll")}</button>}
      </div>
    </section>
  );
}

export function Changelog({ releases }: { releases: LandingRelease[] }) {
  const { t, date } = useI18n();
  if (!releases.length) return null;
  return (
    <section className="section patch-section" aria-labelledby="patch-title" id="changelog">
      <div className="shell">
        <div className="section-heading"><Sprite name="misc/patchnotes-scroll" width={192} columns={5} duration={500} once className="section-emblem" />
          <h2 id="patch-title">{t("patch")}</h2></div>
        <div className="release-grid">{releases.map((release) => <a className="release pixel-frame" key={release.version}
          href={`https://github.com/wallacemt/aws-lab-quest/releases/tag/${encodeURIComponent(release.version)}`} target="_blank" rel="noopener noreferrer">
          <h3 className="pixel-label version-tag">v{release.version.replace(/^v/i, "")}</h3>
          {!Number.isNaN(Date.parse(release.releasedAt)) && <time dateTime={release.releasedAt}>{date.format(new Date(release.releasedAt))}</time>}
          {release.entries.length > 0 ? <ul>{release.entries.slice(0, 3).map(({ category, text }, index) => <li key={`${category}-${index}`}>
            <strong>{["feature", "fix", "improvement", "breaking"].includes(category) ? t(category as Message) : category}</strong><p lang="pt-BR">{text}</p>
          </li>)}</ul> : <p className="release-empty-notes">{t("releaseNotesOnGithub")}</p>}
        </a>)}</div>
      </div>
    </section>
  );
}
