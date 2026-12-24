import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { useI18n } from "../../i18n";
import { appLink } from "../../services/landing-api";

export function PixelArrow(props: ComponentPropsWithoutRef<"svg">) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...props}>
      <path d="M9 3h2v2h2v2h2v2h-2v2h-2v2H9v-3H1V6h8z" fill="currentColor" />
    </svg>
  );
}

export function CtaButton({ variant, enabled }: { variant: "hero" | "nav"; enabled: boolean }) {
  const { t } = useI18n();
  const button = useRef<HTMLAnchorElement>(null);
  const shine = useRef<HTMLSpanElement>(null);
  const play = useRef<(() => void) | null>(null);

  useEffect(() => {
    const link = button.current;
    const glint = shine.current;
    if (!enabled || !link || !glint) return;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    let visible = false;
    let timer = 0;
    let animation: Animation | undefined;

    function schedule() {
      window.clearTimeout(timer);
      if (visible && motion.matches && !document.hidden) timer = window.setTimeout(sweep, 5000);
      else animation?.cancel();
    }

    function sweep() {
      if (!visible || !motion.matches || document.hidden) return;
      if (animation?.playState !== "running") {
        animation = glint!.animate(
          [
            { transform: "translateX(-135%) skewX(-24deg)", opacity: 0 },
            { opacity: 1, offset: 0.35 },
            { opacity: 1, offset: 0.65 },
            { transform: "translateX(135%) skewX(-24deg)", opacity: 0 },
          ],
          { duration: 680, easing: getComputedStyle(link!).getPropertyValue("--ease").trim() },
        );
      }
      schedule();
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.9;
        schedule();
      },
      { threshold: 0.9 },
    );
    observer.observe(link);
    play.current = sweep;
    motion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      animation?.cancel();
      motion.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
      play.current = null;
    };
  }, [enabled]);

  return (
    <a
      ref={button}
      className="act-cta act-pixel"
      data-variant={variant}
      href={appLink("/register")}
      aria-label={t("v9Start")}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") play.current?.();
      }}
      data-cursor="pointer"
    >
      <span className="act-cta-shine" aria-hidden="true">
        <span ref={shine} />
      </span>
      <span className="act-cta-label">{t("v9Start")}</span>
      {variant === "nav" && <span className="act-cta-short">{t("v9StartShort")}</span>}
      <PixelArrow />
    </a>
  );
}
