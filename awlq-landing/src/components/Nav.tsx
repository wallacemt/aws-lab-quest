import { useEffect, useRef, useState } from "react";
import { ArtImage, LoadedImage, Sprite } from "./art";
import { borderArt, useArt } from "../art";
import { languages, useI18n } from "../i18n";
import { type LandingLevel } from "../services/landing-api";
import { levelName } from "../i18n/catalog";
import { chapters } from "../story/chapters";
import { reactWithNimbo } from "../story/reaction";
import { gsap, ScrollTrigger } from "../smooth-scroll";

const tabs = [
  ["certificacoes", "/art/stats/certificacoes.png"], ["recursos", "/art/icons/jornada.png"],
  ["arena", "/art/icons/arena.png"], ["ranking", "/art/icons/leaderboard.png"],
  ["depoimentos", "/art/icons/conquistas.png"],
] as const;

function NavIcon({ index, fallback }: { index: number; fallback?: string }) {
  const getArt = useArt();
  const nav = getArt("nav");
  if (nav.name) return <span className="nav-icon">
    <Sprite name={nav.name} width={48} columns={6} rows={2} frame={index} eager />
    <Sprite name={nav.name} width={48} columns={6} rows={2} row={1} frame={index} className="nav-icon-hover" eager />
  </span>;
  return fallback ? <ArtImage className="nav-icon" src={fallback} width={24} height={24} alt="" /> : <span aria-hidden="true">◎</span>;
}

export function Nav({ levels, entered }: { levels: LandingLevel[]; entered: boolean }) {
  const meter = useRef<HTMLProgressElement>(null);
  const fill = useRef<HTMLElement>(null);
  const scrollThumb = useRef<HTMLElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const tickNodes = useRef<(HTMLAnchorElement | null)[]>([]);
  const [active, setActive] = useState("");
  const [level, setLevel] = useState(0);
  const [complete, setComplete] = useState(false);
  const [open, setOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [languageChange, setLanguageChange] = useState(0);
  const languageButton = useRef<HTMLButtonElement>(null);
  const { t, lang, setLang } = useI18n();
  const getArt = useArt();
  const flags = getArt("flags"), trophy = getArt("trophy"), xp = getArt("xpComplete");
  const languageIndex = languages.indexOf(lang);
  const languageFrame = borderArt(getArt("languageFrame"));
  const toggle = getArt("languageToggle");
  const focus = getArt("focus");

  useEffect(() => {
    if (!languageOpen) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Element && !event.target.closest(".hud-language-picker")) setLanguageOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [languageOpen]);

  useEffect(() => {
    if (!entered || !fill.current) return;
    const setProgress = gsap.quickSetter(fill.current, "scaleX");
    let previousActive = "", previousLevel = -1, finished = false, max = 1, lastPercent = -1;
    let positions: { id: string; y: number }[] = [];
    let ready = false;
    function update(self: ScrollTrigger) {
      const offset = self.scroll();
      const full = ready && max > 1 && offset >= max - 1;
      const progress = full ? 1 : gsap.utils.clamp(0, 0.999, offset / max);
      const percent = full ? 100 : Math.floor(progress * 100);
      if (percent !== lastPercent) { lastPercent = percent; if (meter.current) meter.current.value = percent; }
      setProgress(progress);
      scrollThumb.current?.style.setProperty("--scroll-progress", String(progress));
      const section = (full ? positions.at(-1) : positions.reduce<typeof positions[number] | undefined>((current, item) => item.y <= offset ? item : current, undefined))?.id ?? "";
      if (section !== previousActive) { previousActive = section; setActive(section); }
      const next = Math.min(levels.length - 1, Math.floor(progress * levels.length));
      if (next !== previousLevel) { previousLevel = next; setLevel(next); }
      if (full !== finished) {
        finished = full;
        setComplete(full);
        if (full) reactWithNimbo("cheer");
      }
    }
    const trigger = ScrollTrigger.create({
      start: 0, end: "max", onUpdate: update,
      onRefresh(self) {
        max = Math.max(1, self.end);
        ready = Boolean(document.getElementById("partida"));
        const y = (id: string) => {
          const section = document.getElementById(id);
          return section ? section.getBoundingClientRect().top + self.scroll() : undefined;
        };
        positions = tabs.flatMap(([id]) => {
          const top = y(id);
          return top === undefined ? [] : [{ id, y: Math.max(0, top - innerHeight * .34) }];
        });
        chapters.forEach(({ id }, index) => {
          tickNodes.current[index]?.style.setProperty("--tick", `${gsap.utils.clamp(0, 100, (y(id) ?? 0) / max * 100)}%`);
        });
        update(self);
      },
    });
    return () => trigger.kill();
  }, [entered, levels]);

  return (
    <header className="hud" onKeyDown={(event) => {
      if (event.key !== "Escape") return;
      if (languageOpen) { setLanguageOpen(false); languageButton.current?.focus(); }
      else if (open) { setOpen(false); menu.current?.focus(); }
    }}>
      <nav className="hud-inner" aria-label={t("nav")} style={borderArt(getArt("hud"))}>
        <a className="hud-logo" href="#inicio" data-cursor="pointer"><LoadedImage src="/logo.png" loading="eager" fetchPriority="high" alt={t("home")} width={48} height={48} /></a>
        <div className={`hud-xp${complete ? " is-complete" : ""}`}>
          <div className="hud-xp-heading">
            <span className="pixel-label">{t(complete ? "complete" : "xp")}</span>
            {levels[level]?.name && <small>{levelName(levels[level].name, lang)}</small>}
            {complete && (trophy.name ? <Sprite name={trophy.name} width={48} columns={6} duration={850} eager /> : <span aria-hidden="true">🏆</span>)}
          </div>
          <progress ref={meter} className="sr-only" aria-label={t("scrollProgress")} max={100} value={0} />
          <div className="hud-track"><i ref={fill} aria-hidden="true" />
            {complete && xp.name && <Sprite name={xp.name} width={192} height={32} columns={6} duration={900} eager className="hud-complete-art" />}
            {chapters.map(({ id, title }, index) => <a href={`#${id}`} key={id} className="hud-tick"
              ref={(node) => { tickNodes.current[index] = node; }} aria-label={t(title)}
              title={t(title)} data-label={t(title)} />)}
          </div>
        </div>
        <button ref={menu} type="button" className="hud-menu pixel-button" aria-expanded={open} aria-controls="hud-tabs"
          onClick={() => setOpen(!open)}>{t("menu")}</button>
        <ul className={`hud-tabs${open ? " is-open" : ""}`} id="hud-tabs">
          {tabs.map(([id, icon], index) => <li key={id}><a href={`#${id}`} className="hud-tab" aria-current={active === id ? "location" : undefined}
            style={active === id && getArt("navGlow").url ? { backgroundImage: getArt("navGlow").imageSet } : undefined}
            data-cursor="pointer" onClick={() => { if (open) menu.current?.focus(); setOpen(false); }}>
            <NavIcon index={index} fallback={icon} />{t(id)}</a></li>)}
        </ul>
        <div className="hud-language-picker">
          <button ref={languageButton} type="button" className="hud-language" style={languageFrame}
            aria-label={t("language")} aria-expanded={languageOpen} aria-controls="hud-languages"
            onClick={() => setLanguageOpen(!languageOpen)}>
            {languageChange > 0 && toggle.name
              ? <Sprite key={languageChange} name={toggle.name} once eager onEnd={() => setLanguageChange(0)} />
              : <NavIcon index={5} />}
            {flags.name && <Sprite name={flags.name} frame={languageIndex} eager className="language-current-flag" />}
            <span>{lang === "pt-BR" ? "PT" : lang.toUpperCase()}</span>
          </button>
          <ul id="hud-languages" className="hud-language-options" style={languageOpen ? languageFrame : undefined} hidden={!languageOpen}>
            {languageOpen && languages.map((locale, index) => <li key={locale}>
              <button type="button" lang={locale} aria-pressed={lang === locale} onClick={() => {
                setLang(locale);
                if (lang !== locale) setLanguageChange((count) => count + 1);
                setLanguageOpen(false); languageButton.current?.focus();
              }}>
                {flags.name && <Sprite name={flags.name} frame={index} />}
                {["Português", "English", "Español"][index]}
              </button>
            </li>)}
          </ul>
        </div>
        {focus.url && focus.meta?.nine_slice && <style>{`
          .landing :focus-visible {
            outline-color: transparent;
            outline-offset: 4px;
            box-shadow: 0 0 0 2px var(--pixel-focus);
          }
          .landing :is(.hud-tab, .hud-language, .hud-language-options button, .cartridge, .boss-target):focus-visible::after {
            content: "";
            position: absolute;
            inset: -6px;
            border: 6px solid transparent;
            border-image: ${focus.imageSet} ${focus.meta.nine_slice} stretch;
            pointer-events: none;
          }
        `}</style>}
      </nav>
      {entered && <span className="scroll-indicator" aria-hidden="true"><i ref={scrollThumb} /></span>}
    </header>
  );
}
