import { useLayoutEffect, useRef } from "react";
import type { ActProgress } from "./useActProgress";

export function CountUp({
  value,
  locale,
  progressRef,
}: {
  value: number;
  locale: string;
  progressRef: { current: ActProgress | null };
}) {
  const number = useRef<HTMLSpanElement>(null);
  const progress = useRef(1);
  const formatted = value.toLocaleString(locale);

  useLayoutEffect(() => {
    const node = number.current;
    if (!node) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update: ActProgress = (next) => {
      progress.current = Math.min(1, Math.max(0, next));
      const amount = preference.matches
        ? value
        : Math.round((1 - (1 - progress.current) ** 3) * value);
      const label = amount.toLocaleString(locale);
      if (node.textContent !== label) node.textContent = label;
    };
    const refresh = () => update(progress.current);
    progressRef.current = update;
    refresh();
    preference.addEventListener("change", refresh);
    return () => {
      if (progressRef.current === update) progressRef.current = null;
      preference.removeEventListener("change", refresh);
    };
  }, [locale, progressRef, value]);

  return (
    <span className="act-count">
      <span aria-hidden="true" ref={number}>
        {formatted}
      </span>
      <span className="sr-only">{formatted}</span>
    </span>
  );
}
