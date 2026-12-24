import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { useI18n } from "../../i18n";
import { CountUp } from "./CountUp";
import type { ActProgress } from "./useActProgress";

const COUNT_DURATION = 1600;

export function QuestionsRibbon({
  value,
  entered,
  introStart,
  delay,
}: {
  value: number;
  entered: boolean;
  introStart: RefObject<number>;
  delay: number;
}) {
  const { lang, t, number } = useI18n();
  const progress = useRef<ActProgress>(null);
  const ribbon = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!entered) return;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    if (!motion.matches) return;
    const start = Math.max(performance.now(), introStart.current + delay);
    const node = ribbon.current;
    let frame = 0;
    progress.current?.(0);
    function draw(time: number) {
      const phase = Math.max(0, Math.min(1, (time - start) / COUNT_DURATION));
      progress.current?.(phase);
      if (phase < 1) frame = requestAnimationFrame(draw);
      else if (node) node.dataset.counted = "";
    }
    const timer = window.setTimeout(
      () => {
        frame = requestAnimationFrame(draw);
      },
      Math.max(0, start - performance.now()),
    );
    function settle() {
      if (motion.matches) return;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      progress.current?.(1);
    }
    motion.addEventListener("change", settle);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      motion.removeEventListener("change", settle);
      if (node) delete node.dataset.counted;
    };
  }, [delay, entered, introStart]);

  return (
    <>
      <span
        ref={ribbon}
        className="act-questions-ribbon act-pixel"
        style={{ "--count-width": `${number.format(value).length}ch` } as CSSProperties}
      >
        <span className="act-ribbon-shine" aria-hidden="true" />
        <CountUp value={value} locale={lang} progressRef={progress} />
      </span>{" "}
      {t("v9Stats")}
    </>
  );
}
