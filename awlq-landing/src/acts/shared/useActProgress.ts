import { useEffect, useRef, type RefObject } from "react";
import { ScrollTrigger } from "../../smooth-scroll";

export type ActProgress = (progress: number) => void;

export function useActProgress(
  track: RefObject<HTMLElement | null>,
  onProgress: ActProgress,
  enabled = true,
) {
  const callback = useRef(onProgress);

  useEffect(() => {
    callback.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    const node = track.current;
    if (!enabled || !node) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let trigger: ScrollTrigger | undefined;
    const update = (self: ScrollTrigger) => callback.current(self.progress);

    function setup() {
      trigger?.kill();
      trigger = undefined;
      if (preference.matches) {
        callback.current(1);
        return;
      }
      trigger = ScrollTrigger.create({
        trigger: node,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: update,
        onRefresh: update,
      });
      update(trigger);
    }

    setup();
    preference.addEventListener("change", setup);
    return () => {
      trigger?.kill();
      preference.removeEventListener("change", setup);
    };
  }, [enabled, track]);
}
