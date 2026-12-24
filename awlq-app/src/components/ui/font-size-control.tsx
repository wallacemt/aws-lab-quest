"use client";

import { useAccessibility } from "@/hooks/useAccessibility";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

export function FontSizeControl() {
  const {
    fontScale,
    hydrated,
    canIncrease,
    canDecrease,
    increaseFontSize,
    decreaseFontSize,
    resetFontSize,
  } = useAccessibility();

  if (!hydrated) {
    return null;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex w-full items-center justify-between gap-1 font-reading text-[15px] font-bold">
          <button
            type="button"
            onClick={decreaseFontSize}
            disabled={!canDecrease}
            aria-label="Diminuir fonte"
            title="Diminuir fonte"
            className="min-h-10 min-w-10 rounded-xl bg-[var(--pixel-muted)] px-2 disabled:opacity-40"
          >
            A-
          </button>
          <button
            type="button"
            onClick={increaseFontSize}
            disabled={!canIncrease}
            aria-label="Aumentar fonte"
            title="Aumentar fonte"
            className="min-h-10 min-w-10 rounded-xl bg-[var(--pixel-muted)] px-2 disabled:opacity-40"
          >
            A+
          </button>
          <button
            type="button"
            onClick={resetFontSize}
            aria-label="Resetar fonte"
            title="Resetar fonte"
            className="min-h-10 min-w-10 rounded-xl bg-[var(--pixel-muted)] px-2"
          >
            100%
          </button>
          <span className="px-1 tabular-nums text-[var(--pixel-subtext)]">
            {Math.round(fontScale * 100)}%
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent>Alterar Fonte</TooltipContent>
    </Tooltip>
  );
}
