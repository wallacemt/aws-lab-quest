import { PixelCard } from "@/components/ui/pixel-card";
import { LEVELS, getLevel, getLevelProgressPercent } from "@/lib/levels";

export function XPPanel({ xp }: { xp: number }) {
  const level = getLevel(xp);
  const nextLevel = LEVELS.find((item) => item.number === level.number + 1);

  return (
    <PixelCard className="space-y-3 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xl font-extrabold">{level.name}</p>
        <p className="text-base font-bold tabular-nums">{xp} XP</p>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-[var(--pixel-muted)]" aria-hidden="true">
        <div
          className="h-full rounded-full bg-[var(--pixel-primary)] transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${getLevelProgressPercent(xp)}%` }}
        />
      </div>
      <p className="text-base text-[var(--pixel-subtext)]">
        {nextLevel
          ? `Faltam ${Math.max(0, nextLevel.min - xp)} XP para ${nextLevel.name}.`
          : "Você chegou ao nível máximo."}
      </p>
    </PixelCard>
  );
}
