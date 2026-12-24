import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let activeLenis: Lenis | null = null;
let paused = false;

export function pausePageScroll() {
  paused = true;
  activeLenis?.stop();
  return () => {
    paused = false;
    if (document.visibilityState === "visible") activeLenis?.start();
  };
}

/** Lenis drives the scroll; GSAP's ticker drives Lenis so ScrollTrigger stays in sync. */
export function initSmoothScroll() {
  const lenis = reducedMotion()
    ? null
    : new Lenis({ lerp: 0.082, wheelMultiplier: 0.88, syncTouch: false, smoothWheel: true });
  activeLenis = lenis;
  lenis?.on("scroll", ScrollTrigger.update);

  function navigate(event: MouseEvent) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const anchor = event
      .composedPath()
      .find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement);
    const hash = anchor?.getAttribute("href");
    if (!hash?.startsWith("#") || anchor?.target || anchor?.hasAttribute("download")) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;

    event.preventDefault();
    if (location.hash !== hash) history.pushState(null, "", hash);
    function focusTarget() {
      if (hash === "#inicio" || hash === "#conteudo") target?.focus({ preventScroll: true });
    }
    if (lenis && !reducedMotion())
      lenis.scrollTo(hash === "#inicio" ? 0 : target, { onComplete: focusTarget });
    else {
      if (hash === "#inicio") window.scrollTo(0, 0);
      else target.scrollIntoView();
      focusTarget();
    }
  }
  document.addEventListener("click", navigate);
  const tick = (t: number) => lenis?.raf(t * 1000);
  if (lenis) gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  function resumeAfterWindowChange() {
    if (paused || document.visibilityState !== "visible") return;
    lenis?.start();
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      ScrollTrigger.update();
    });
  }
  function handleVisibility() {
    if (document.visibilityState === "hidden") lenis?.stop();
    else resumeAfterWindowChange();
  }
  document.addEventListener("visibilitychange", handleVisibility);
  window.addEventListener("focus", resumeAfterWindowChange);
  window.addEventListener("pageshow", resumeAfterWindowChange);
  if (paused || document.visibilityState === "hidden") lenis?.stop();
  return () => {
    document.removeEventListener("click", navigate);
    document.removeEventListener("visibilitychange", handleVisibility);
    window.removeEventListener("focus", resumeAfterWindowChange);
    window.removeEventListener("pageshow", resumeAfterWindowChange);
    gsap.ticker.remove(tick);
    activeLenis = null;
    lenis?.destroy();
  };
}

export { gsap, ScrollTrigger };
