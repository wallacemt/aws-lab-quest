import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type RefObject,
} from "react";
import { useI18n, type Message } from "../i18n";
import { appLink, type LandingStats } from "../services/landing-api";
import { gsap } from "../smooth-scroll";
import { Icon, Nimbo, type IconName } from "./shared/Sprite";
import { Hotspot } from "./shared/Hotspot";
import { AwsMark } from "./shared/AwsMark";
import { CtaButton, PixelArrow } from "./shared/CtaButton";
import { QuestionsRibbon } from "./shared/QuestionsRibbon";
import { ShopTooltip } from "./shared/ShopTooltip";
import { actEase } from "./shared/actEase";

const LEDE_DELAY = 1000;
const MOBILE = "(max-width: 640px)";
const HOVER_EXIT = 135;

const shops = [
  {
    name: "v9Arena",
    description: "v9ArenaDesc",
    icon: "arena",
    path: "/arena",
    x: 9,
    y: 50,
    mobile: [14, 70],
  },
  {
    name: "v9Ranking",
    description: "v9RankingDesc",
    icon: "ranking",
    path: "/leaderboard",
    x: 24,
    y: 52,
    mobile: [85, 70],
  },
  {
    name: "v9Exams",
    description: "v9ExamsDesc",
    icon: "mock-exams",
    path: "/simulado",
    x: 35,
    y: 48,
  },
  {
    name: "v9Library",
    description: "v9LibraryDesc",
    icon: "library",
    path: "/biblioteca",
    x: 51,
    y: 50,
    mobile: [50, 65],
  },
  { name: "v9Mentor", description: "v9MentorDesc", icon: "mentor", path: "/mentor", x: 67, y: 45 },
  {
    name: "v9Cards",
    description: "v9CardsDesc",
    icon: "flashcards",
    path: "/flashcards",
    x: 79,
    y: 50,
  },
  { name: "v9News", description: "v9NewsDesc", icon: "portal", path: "/changelog", x: 93, y: 52 },
] satisfies {
  name: Message;
  description: Message;
  icon: IconName;
  path: string;
  x: number;
  y: number;
  mobile?: [number, number];
}[];

type Shop = (typeof shops)[number];

function animateStreet(stage: HTMLElement, ease: (progress: number) => number) {
  const find = (selector: string) => stage.querySelector<HTMLElement>(selector)!;
  const skyFar = find(".act-sky-far");
  const skyMid = find(".act-sky-mid");
  const street = find(".act-street-depth");
  const copy = find(".act-street-copy");
  const light = gsap.utils.toArray<HTMLElement>(".act-shop-glow", stage);
  const nimbo = find(".act-nimbo-entry");
  const timeline = gsap.timeline({ defaults: { ease } });
  timeline
    .from(".act-scene-entry", { y: 40, opacity: 0, duration: 0.6 }, 0)
    .from(".act-street-tag", { y: 24, opacity: 0, duration: 0.52 }, 0.5)
    .from(".act-street-heading", { y: 24, opacity: 0, duration: 0.9 }, 0.7)
    .from(".act-street-lede", { y: 24, opacity: 0, duration: 0.52 }, LEDE_DELAY / 1000)
    .from(".act-street-actions, .act-street-hint", { y: 24, opacity: 0, duration: 0.52 }, 1.6)
    .from(nimbo, { x: () => -stage.offsetWidth * 0.28, duration: 0.6 }, 1.6)
    .set(nimbo, { attr: { "data-arriving": "true" } }, 1.6)
    .set(nimbo, { attr: { "data-arriving": "false" } }, 2.2);

  const mobile = matchMedia(MOBILE);
  const order = mobile.matches ? [0, 3, 1] : [0, 1, 2, 4, 5, 3, 6];
  order.forEach((index, step) => {
    const time = 1.2 + 0.12 * step;
    timeline
      .fromTo(light[index], { opacity: 0 }, { opacity: 0.55, duration: 0.09 }, time)
      .to(light[index], { opacity: 0, duration: 0.18, clearProps: "opacity" }, time + 0.09);
  });

  const motion = { duration: 0.22, ease };
  const streetX = gsap.quickTo(street, "x", motion);
  const streetY = gsap.quickTo(street, "y", motion);
  const farX = gsap.quickTo(skyFar, "x", motion);
  const farY = gsap.quickTo(skyFar, "y", motion);
  const midX = gsap.quickTo(skyMid, "x", motion);
  const midY = gsap.quickTo(skyMid, "y", motion);
  const copyY = gsap.quickTo(copy, "y", motion);
  const copyOpacity = gsap.quickTo(copy, "opacity", motion);
  const streetOpacity = gsap.quickTo(street, "opacity", motion);
  const fine = matchMedia("(pointer: fine)");
  let frame = 0;
  let x = 0,
    y = 0;
  let lastX = NaN,
    lastY = NaN,
    lastTravel = NaN,
    lastExit = NaN;

  function draw() {
    frame = 0;
    const range = stage.offsetHeight * 0.4;
    const bounds = stage.getBoundingClientRect();
    const travel = Math.min(range, Math.max(0, -bounds.top));
    const exit = gsap.utils.clamp(0, 1, (1 - bounds.bottom / window.innerHeight - 0.32) / 0.62);
    if (lastX === x && lastY === y && lastTravel === travel && lastExit === exit) return;
    lastX = x;
    lastY = y;
    lastTravel = travel;
    lastExit = exit;
    const progress = travel / range;
    streetX(x * 6);
    // Compensa 15% da rolagem nativa para a rua subir a 85% da velocidade.
    streetY(travel * 0.15 + y * 6 - exit * 56);
    streetOpacity(street.matches(":focus-within") ? 1 : 1 - exit);
    farX(x * 12);
    farY(Math.max(-12, Math.min(12, y * 12 - progress * 10)));
    midX(x * 24);
    midY(Math.max(-24, Math.min(24, y * 24 - progress * 22)));
    copyY(-24 * progress);
    copyOpacity(1 - progress);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function point(event: PointerEvent) {
    if (!fine.matches || event.pointerType === "touch") return;
    const bounds = stage.getBoundingClientRect();
    x = (2 * (event.clientX - bounds.left)) / bounds.width - 1;
    y = (2 * (event.clientY - bounds.top)) / bounds.height - 1;
    schedule();
  }

  function reset() {
    x = y = 0;
    schedule();
  }
  stage.addEventListener("pointermove", point);
  stage.addEventListener("pointerleave", reset);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  schedule();
  return () => {
    cancelAnimationFrame(frame);
    stage.removeEventListener("pointermove", point);
    stage.removeEventListener("pointerleave", reset);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

function useStreetMotion(
  root: RefObject<HTMLElement | null>,
  entered: boolean,
  introStart: RefObject<number>,
) {
  useLayoutEffect(() => {
    const stage = root.current;
    if (!entered || !stage) return;
    introStart.current = performance.now();
    let media: ReturnType<typeof gsap.matchMedia> | undefined;

    try {
      const ease = actEase(stage);
      media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => animateStreet(stage, ease), stage);
    } catch {
      // Se a coreografia falhar, os estilos estáticos mantêm a rua navegável.
      media?.revert();
      return;
    }

    return () => media.revert();
  }, [entered, introStart, root]);
}

export function Act1Street({
  entered,
  stats,
  version,
}: {
  entered: boolean;
  stats?: LandingStats;
  version: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const introStart = useRef(0);
  const leaveTimer = useRef(0);
  const openCard = useRef<HTMLAnchorElement>(null);
  type ShopTarget = { shop: Shop; anchor: HTMLAnchorElement };
  const [hovered, setHovered] = useState<ShopTarget>();
  const [focused, setFocused] = useState<ShopTarget>();
  const [selected, setSelected] = useState<ShopTarget>();
  const [compact, setCompact] = useState(() => matchMedia(MOBILE).matches);
  const [interacted, setInteracted] = useState(false);
  const { t } = useI18n();
  const target = selected ?? hovered ?? focused;
  const active = target?.shop;
  useStreetMotion(stage, entered, introStart);

  useLayoutEffect(() => {
    if (selected) openCard.current?.focus({ preventScroll: true });
  }, [selected]);

  useEffect(() => {
    const media = matchMedia(MOBILE);
    const reset = () => {
      setCompact(media.matches);
      setHovered(undefined);
      setSelected(undefined);
    };
    media.addEventListener("change", reset);
    return () => {
      clearTimeout(leaveTimer.current);
      media.removeEventListener("change", reset);
    };
  }, []);

  function dismissCard() {
    setSelected(undefined);
    selected?.anchor.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!target) return;
    function escape(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== "Escape") return;
      clearTimeout(leaveTimer.current);
      setSelected(undefined);
      setHovered(undefined);
      selected?.anchor.focus({ preventScroll: true });
      setFocused(undefined);
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [selected, target]);

  function chooseShop(event: MouseEvent<HTMLAnchorElement>, shop: Shop) {
    if (!compact || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (selected?.shop === shop) return;
    event.preventDefault();
    setInteracted(true);
    setSelected({ shop, anchor: event.currentTarget });
  }

  function deferClose() {
    clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => setHovered(undefined), HOVER_EXIT);
  }

  const title = (shop: Shop) =>
    shop.path === "/changelog" && version
      ? `${t(shop.name)} · ${version.startsWith("v") ? version : `v${version}`}`
      : t(shop.name);

  return (
    <section
      id="inicio"
      tabIndex={-1}
      className="act-street"
      data-act="1"
      data-nav="dark"
      aria-labelledby="street-title"
      data-explored={interacted}
    >
      <div className="act-street-stage" ref={stage}>
        <div className="act-atmosphere act-scene-entry" aria-hidden="true">
          <div className="act-sky-far" />
          <div className="act-sky-mid" />
        </div>
        <div className="act-street-copy" ref={copy}>
          <p className="act-street-tag act-pixel">CLOUD TOWN · AWS LAB QUEST</p>
          <h1 className="act-street-heading" id="street-title">
            <span>
              {t("v9Title")}{" "}
              <span className="act-aws-phrase">
                <AwsMark /> {t("v9TitleAfterMark")}
              </span>
            </span>{" "}
            <span>
              <em>{t("v9TitleEnd")}</em>
            </span>
          </h1>
          <p className="act-street-lede">
            {stats ? (
              <QuestionsRibbon
                value={stats.questions}
                entered={entered}
                introStart={introStart}
                delay={LEDE_DELAY}
              />
            ) : (
              t("v9Fallback")
            )}
          </p>
          <div className="act-street-actions">
            <CtaButton variant="hero" enabled={entered} />
            <a className="act-secondary" href={appLink("/login")} data-cursor="pointer">
              <span>{t("v9Login")}</span>
              <PixelArrow />
            </a>
          </div>
          <p className="act-street-hint">
            <Nimbo pose="point" size={32} />
            <span className="act-hint-mouse">{t("v9HintMouse")}</span>
            <span className="act-hint-touch">{t("v9HintTouch")}</span>
          </p>
        </div>
        <div className="act-street-depth">
          <div
            className="act-street-map act-scene-entry"
            style={
              {
                "--nimbo-x": (active?.x ?? 40) / 100,
                "--nimbo-mobile-x": (active?.mobile?.[0] ?? 40) / 100,
              } as CSSProperties
            }
          >
            <picture>
              <source
                media="(max-width: 640px)"
                srcSet="/art/v9/scenes/hero-street-mobile.webp"
                width="1440"
                height="2560"
              />
              <img
                className="act-street-image"
                src="/art/v9/scenes/hero-street.webp"
                width="3840"
                height="1632"
                alt=""
                fetchPriority="high"
                decoding="async"
              />
            </picture>
            <div
              className="act-nimbo-at"
              onTransitionRun={(event) => {
                if (event.target === event.currentTarget && event.propertyName === "transform") {
                  event.currentTarget.dataset.walking = "";
                }
              }}
              onTransitionEnd={(event) => {
                if (event.target === event.currentTarget && event.propertyName === "transform") {
                  delete event.currentTarget.dataset.walking;
                }
              }}
              onTransitionCancel={(event) => {
                if (event.target === event.currentTarget && event.propertyName === "transform") {
                  delete event.currentTarget.dataset.walking;
                }
              }}
            >
              <div className="act-nimbo-entry">
                <span className="act-nimbo-standing">
                  <Nimbo size={72} pose={active ? "point" : "idle"} blink />
                </span>
                <span className="act-nimbo-arriving">
                  <Nimbo size={72} pose="idle" walking />
                </span>
              </div>
            </div>
            {shops.map((shop) => (
              <div
                key={shop.path}
                className="act-shop"
                data-mobile={Boolean(shop.mobile)}
                style={
                  {
                    "--shop-x": shop.x / 100,
                    "--shop-y": `${shop.y}%`,
                    "--shop-mobile-x": shop.mobile?.[0] ? `${shop.mobile[0]}%` : undefined,
                    "--shop-mobile-y": shop.mobile?.[1] ? `${shop.mobile[1]}%` : undefined,
                  } as CSSProperties
                }
              >
                <Hotspot
                  href={appLink(shop.path)}
                  label={title(shop)}
                  active={active === shop}
                  aria-expanded={compact ? selected?.shop === shop : undefined}
                  aria-controls={compact ? "street-shop-preview" : undefined}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse" && !compact) {
                      clearTimeout(leaveTimer.current);
                      setHovered({ shop, anchor: event.currentTarget });
                      setInteracted(true);
                    }
                  }}
                  onPointerLeave={deferClose}
                  onFocus={(event) => {
                    if (!compact) {
                      if (event.currentTarget.matches(":focus-visible")) {
                        clearTimeout(leaveTimer.current);
                        setHovered(undefined);
                      }
                      setFocused({ shop, anchor: event.currentTarget });
                    }
                    setInteracted(true);
                  }}
                  onBlur={() => setFocused(undefined)}
                  onClick={(event) => chooseShop(event, shop)}
                />
              </div>
            ))}
          </div>
        </div>
        <ul className="act-street-chips" aria-label={t("v9App")}>
          {shops
            .filter((shop) => !shop.mobile)
            .map((shop) => (
              <li key={shop.path}>
                <a
                  href={appLink(shop.path)}
                  data-cursor="pointer"
                  aria-expanded={selected?.shop === shop}
                  aria-controls="street-shop-preview"
                  onClick={(event) => chooseShop(event, shop)}
                >
                  <Icon name={shop.icon} size={24} />
                  {title(shop)}
                </a>
              </li>
            ))}
        </ul>
      </div>
      <ShopTooltip
        preview={
          active
            ? {
                title: title(active),
                description: t(active.description),
                icon: active.icon,
                href: appLink(active.path),
              }
            : undefined
        }
        anchor={target?.anchor}
        copy={copy}
        mobile={compact}
        openLink={openCard}
        onDismiss={dismissCard}
        onEnter={() => clearTimeout(leaveTimer.current)}
        onLeave={deferClose}
      />
    </section>
  );
}
