import { useLayoutEffect, useRef } from "react";
import type { ActProgress } from "./useActProgress";

export function WordReveal({
  text,
  progressRef,
}: {
  text: string;
  progressRef: { current: ActProgress | null };
}) {
  const root = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const words = root.current?.querySelectorAll<HTMLElement>(".w");
    if (!words) return;
    const update: ActProgress = (progress) => {
      words.forEach((word, index) => {
        const phase = Math.min(1, Math.max(0, progress * words.length - index));
        word.style.setProperty("--word-opacity", String(0.18 + 0.82 * phase));
      });
    };
    progressRef.current = update;
    return () => {
      if (progressRef.current === update) progressRef.current = null;
    };
  }, [progressRef, text]);

  // `*palavra*` marca ênfase (a pontuação colada continua fora do destaque).
  return (
    <span ref={root} className="act-word-reveal" role="group" aria-label={text.replace(/\*/g, "")}>
      {text.split(/(\s+)/).map((part, index) => {
        if (!/\S/.test(part)) return part;
        const em = /^\*(.+)\*(\W*)$/.exec(part);
        return (
          <span key={index} className="w" aria-hidden="true">
            {em ? (
              <>
                <em>{em[1]}</em>
                {em[2]}
              </>
            ) : (
              part
            )}
          </span>
        );
      })}
    </span>
  );
}
