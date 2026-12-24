import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { CtaButton } from "../acts/shared/CtaButton";
import { LangMenu } from "./LangMenu";

const NAV_LINKS = [
  { id: "app", label: "v9App" },
  { id: "numeros", label: "v9Numbers" },
  { id: "progressao", label: "v9Progression" },
  { id: "depoimentos", label: "depoimentos" },
] as const;

type Destination = (typeof NAV_LINKS)[number]["id"];

export function Nav({ entered }: { entered: boolean }) {
  const nav = useRef<HTMLElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const links = useRef<Partial<Record<Destination, HTMLAnchorElement | null>>>({});
  const [ready, setReady] = useState<Destination[]>([]);
  const [current, setCurrent] = useState<Destination>();
  const { t } = useI18n();

  useEffect(() => {
    const menu = nav.current;
    const bar = fill.current;
    const main = document.getElementById("conteudo");
    const marker = indicator.current;
    if (!entered || !menu || !bar || !main || !marker) return;

    const activeLine = Number.parseFloat(
      getComputedStyle(menu).getPropertyValue("--nav-clearance"),
    );
    let frame = 0;
    let scenes: HTMLElement[] = [];
    let targets: { id: Destination; section: HTMLElement }[] = [];
    const observer = new IntersectionObserver(schedule);
    const resize = new ResizeObserver(schedule);

    function update() {
      frame = 0;
      const available = document.documentElement.scrollHeight - window.innerHeight;
      bar!.style.transform = `scaleX(${available > 0 ? Math.min(1, Math.max(0, window.scrollY / available)) : 0})`;
      const axis = menu!.getBoundingClientRect().top + menu!.offsetHeight / 2;
      const scene = scenes.find((item) => {
        const { top, bottom } = item.getBoundingClientRect();
        return top <= axis && bottom > axis;
      });
      menu!.dataset.theme = scene?.dataset.nav ?? "dark";

      const active = targets.find(({ section }) => {
        const { top, bottom } = section.getBoundingClientRect();
        return top <= activeLine && bottom > activeLine;
      });
      const link = active && links.current[active.id];
      if (link?.offsetWidth) {
        marker!.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth})`;
      }
      marker!.dataset.visible = String(Boolean(link?.offsetWidth));
      setCurrent(active?.id);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function collect() {
      const nextScenes = Array.from(main!.querySelectorAll<HTMLElement>("[data-nav]"));
      if (
        scenes.length !== nextScenes.length ||
        scenes.some((scene, index) => scene !== nextScenes[index])
      ) {
        observer.disconnect();
        scenes = nextScenes;
        scenes.forEach((scene) => observer.observe(scene));
      }
      targets = NAV_LINKS.flatMap(({ id }) => {
        const section = document.getElementById(id);
        return section ? [{ id, section }] : [];
      });
      const ids = targets.map(({ id }) => id);
      setReady((previous) => (previous.join() === ids.join() ? previous : ids));
      schedule();
    }

    const mutations = new MutationObserver((records) => {
      if (
        records.some(
          (record) =>
            record.type === "attributes" ||
            [...record.addedNodes, ...record.removedNodes].some(
              (node) =>
                node instanceof Element &&
                (node.matches("[id], [data-nav]") || node.querySelector("[id], [data-nav]")),
            ),
        )
      )
        collect();
    });
    mutations.observe(main, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["id", "data-nav"],
    });
    resize.observe(document.body);
    for (const item of menu.querySelectorAll(".act-nav-item")) resize.observe(item);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    collect();
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [entered]);

  return (
    <header>
      <span ref={fill} className="act-page-progress" aria-hidden="true" />
      <nav ref={nav} className="act-nav" data-theme="dark" aria-label={t("nav")}>
        <a
          href="#inicio"
          className="act-brand act-pixel"
          aria-label={t("home")}
          data-cursor="pointer"
        >
          <img src="/brand/lq-symbol.svg" width="30" height="30" alt="" decoding="async" />{" "}
          <span>Lab Quest</span>
        </a>
        <div className="act-nav-links">
          {NAV_LINKS.map(({ id, label }) => (
            <span key={id} className="act-nav-item">
              {ready.includes(id) ? (
                <a
                  ref={(node) => {
                    links.current[id] = node;
                  }}
                  href={`#${id}`}
                  aria-current={current === id ? "location" : undefined}
                  data-cursor="pointer"
                >
                  {t(label)}
                </a>
              ) : (
                <span
                  role="link"
                  aria-disabled="true"
                  title={import.meta.env.DEV ? t("v9Soon") : undefined}
                >
                  {t(label)}
                </span>
              )}
            </span>
          ))}
          <span ref={indicator} className="act-nav-indicator" aria-hidden="true" />
        </div>
        <div className="act-nav-actions">
          <LangMenu />
          <CtaButton variant="nav" enabled={entered} />
        </div>
      </nav>
    </header>
  );
}
