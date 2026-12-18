import { gsap, reducedMotion } from "./smooth-scroll";

// A API e os manifestos podem chegar depois da primeira dobra.
export function enterLanding(landing: HTMLElement, loader: HTMLElement, finish: () => void) {
  const island = landing.querySelector<HTMLImageElement>(".hero-island img");
  let started = false;
  let fade: gsap.core.Tween | undefined;
  const deadline = window.setTimeout(reveal, 350);

  function reveal() {
    if (started) return;
    started = true;
    clearTimeout(deadline);
    landing.style.visibility = "visible";
    if (reducedMotion()) finish();
    else fade = gsap.to(loader, { opacity: 0, duration: 0.18, onComplete: finish });
  }

  if (island) void island.decode().then(reveal, reveal);
  else reveal();
  return () => {
    started = true;
    clearTimeout(deadline);
    fade?.kill();
    landing.style.removeProperty("visibility");
  };
}
