import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArtImage, Art, artUrl, Sprite } from "../components/art";
import { borderArt, useArt } from "../art";
import { useInView } from "../hooks/useInView";
import { useI18n, type Message } from "../i18n";
import { appLink, type LandingFeature } from "../services/landing-api";
import { gsap, reducedMotion } from "../smooth-scroll";
import { Chapter } from "../story/Chapter";
import { reactWithNimbo } from "../story/reaction";

const groups = ["estudar", "competir", "evoluir", "comunidade"] as const;
const extraIcons = new Set(["sprint", "noticias", "changelog", "players"]);
const standardIcons = new Set(["simulado", "lab", "kc", "trilhas", "biblioteca", "arena", "desafio-semanal", "leaderboard",
  "jornada", "revisao", "flashcards", "mentor", "quiz-diario", "conquistas"]);

function move(event: KeyboardEvent<HTMLButtonElement>) {
  const offsets: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const offset = offsets[event.key];
  if (!offset) return;
  const group = event.currentTarget.closest("ul");
  if (!group) return;
  const grid = [...group.querySelectorAll<HTMLButtonElement>(".cartridge")];
  const columns = getComputedStyle(group).gridTemplateColumns.split(" ").length;
  const index = grid.indexOf(event.currentTarget);
  const next = index + offset[0] + offset[1] * columns;
  event.preventDefault();
  if (grid[next]) grid[next].focus();
  else {
    const adjacent = offset[0] + offset[1] > 0 ? group.parentElement?.nextElementSibling : group.parentElement?.previousElementSibling;
    const slots = adjacent?.querySelectorAll<HTMLButtonElement>(".cartridge");
    slots?.[Math.min(index % columns, slots.length - 1)]?.focus();
  }
}

function FeatureIcon({ icon, emoji }: Pick<LandingFeature, "icon" | "emoji">) {
  const path = extraIcons.has(icon) ? artUrl(`features/icons-extra/${icon}`)
    : standardIcons.has(icon) ? `/art/icons/${icon}.png` : null;
  return path ? <ArtImage className="feature-icon" src={path} alt="" width="48" height="48" loading="lazy" decoding="async" />
    : <span className="feature-icon" aria-hidden="true">{emoji || "◆"}</span>;
}

function Slot({ item, selected, onPreview, onSelect }: {
  item: LandingFeature; selected: boolean; onPreview: (key?: string) => void; onSelect: (key: string) => void;
}) {
  const [hot, setHot] = useState(false);
  const art = useArt()("slot");
  const activate = () => { setHot(true); onPreview(item.key); };
  const deactivate = () => { setHot(false); onPreview(); };
  return <li><button type="button" className="cartridge" data-cursor="pointer" aria-controls="console-preview" aria-pressed={selected}
    onPointerEnter={(event) => { if (event.pointerType !== "touch") activate(); }} onPointerLeave={deactivate}
    onFocus={activate} onBlur={deactivate} onKeyDown={move} onClick={() => onSelect(item.key)}>
    <span className="cartridge-art">
      {art.name ? <Sprite name={art.name} width={112} columns={3} frame={selected ? 2 : hot ? 1 : 0} className="slot-art" />
        : <Art name={`features/cartridge-${groups.find((group) => group === item.group) ?? "comunidade"}`} />}
      <FeatureIcon icon={item.icon} emoji={item.emoji} />
    </span>
    <span>{item.title}</span>
  </button></li>;
}

export function Features({ features, questions }: { features: LandingFeature[]; questions?: number }) {
  const [selectedKey, setSelectedKey] = useState<string>();
  const [previewKey, setPreviewKey] = useState<string>();
  const [insertion, setInsertion] = useState(0);
  const layout = useRef<HTMLDivElement>(null);
  const visible = useInView(layout, "150px");
  const icon = useRef<HTMLSpanElement>(null);
  const { t, number } = useI18n();
  const art = useArt();
  const consoleArt = art("console"), insert = art("insert"), led = art("consoleLed");
  const bezel = art("bezel");
  const isV4 = consoleArt.name?.startsWith("/art/v4/");
  const screen = consoleArt.meta?.screen_rect;
  const screenStyle = screen && consoleArt.meta ? {
    "--screen-x": `${100 * screen.x / consoleArt.meta.largura}%`,
    "--screen-y": `${100 * screen.y / consoleArt.meta.altura}%`,
    "--screen-width": `${100 * screen.width / consoleArt.meta.largura}%`,
    "--screen-height": `${100 * screen.height / consoleArt.meta.altura}%`,
  } as CSSProperties : undefined;
  const selected = features.find((item) => item.key === (previewKey ?? selectedKey)) ?? features[0];
  const knownGroups = new Set<string>(groups);
  const groupKeys = [...new Set<string>([...groups, ...features.map(({ group }) => group)])];
  useLayoutEffect(() => {
    if (!insertion || insert.available || reducedMotion() || !icon.current) return;
    const animation = gsap.fromTo(icon.current, { y: -22, opacity: .25 }, { y: 0, opacity: 1, duration: .32, ease: "back.out(1.3)" });
    return () => { animation.kill(); };
  }, [insertion, insert.available]);

  return <Chapter index={2}>{selected && <div ref={layout} className="shell chapter-body feature-layout">
    <div className={`feature-console${screenStyle ? " is-xl" : ""}${isV4 ? " console-v4" : ""}`} style={screenStyle}>
      <div className="console-machine">
        <Art upgrade="console" width={1280} height={720} />
        {!screenStyle && <span ref={icon} className="console-icon"><FeatureIcon icon={selected.icon} emoji={selected.emoji} /></span>}
        {led.name && <Sprite name={led.name} width={32} columns={4} duration={800} className="console-led" />}
        {insertion > 0 && insert.name && <Sprite key={insertion} name={insert.name} width={112} columns={6} duration={450} once className="console-insert" />}
      </div>
      <div className="console-screen pixel-frame" id="console-preview">
        {isV4 ? <Art name={bezel.name} className="console-bezel" />
          : <Art upgrade="scanlines" className="console-scanlines" width={640} height={360} />}
        <div className="console-cartridge"><FeatureIcon icon={selected.icon} emoji={selected.emoji} /></div>
        <div className="console-copy" role="status" aria-atomic="true"><h3>{selected.title}</h3><p>{selected.description}</p></div>
        <a className="text-link console-open" href={appLink(selected.href)} aria-label={t("openFeature", { name: selected.title })} data-cursor="pointer">{t("openCartridge")} ↗</a>
      </div>
    </div>
    <div className="cartridge-groups">
      <h3>{t("console")}</h3><p>{t("consoleDesc")}</p>
      {typeof questions === "number" && <p className="feature-count">{t("activeQuestions", { n: number.format(questions) })}</p>}
      {groupKeys.map((key, index) => {
        const items = features.filter((item) => item.group === key);
        if (!items.length) return null;
        return <section key={key} aria-labelledby={`feature-group-${index}`} className="cartridge-group">
          <h4 className="pixel-label" id={`feature-group-${index}`} style={visible ? borderArt(art("slotGroup")) : undefined}>
            {knownGroups.has(key) ? t(key as Message) : key}
          </h4>
          <ul>{items.map((item) => <Slot key={item.key} item={item} selected={(selectedKey ?? features[0]?.key) === item.key}
            onPreview={setPreviewKey} onSelect={(id) => {
              setSelectedKey(id); setPreviewKey(undefined); setInsertion((current) => current + 1); reactWithNimbo("type");
            }} />)}</ul>
        </section>;
      })}
    </div>
  </div>}</Chapter>;
}
