"use client";

import { useState } from "react";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { getTaskXpByDifficulty } from "@/lib/levels";
import type { Task, TaskDifficulty } from "@/lib/types";

const DIFFICULTY_LABEL: Record<TaskDifficulty, string> = {
  easy: "Fácil",
  medium: "Média",
  hard: "Difícil",
  nightmare: "Pesadelo",
};
const CHIP_CLASS = "rounded-full bg-[var(--pixel-muted)] px-3 py-1 text-sm font-bold";

export function TaskCard({
  task,
  onToggle,
  index,
}: {
  task: Task;
  onToggle: (taskId: number, checked: boolean) => void;
  index: number;
}) {
  const [showHints, setShowHints] = useState(false);
  const difficulty = task.difficulty ?? "medium";

  return (
    <PixelCard
      className={`flex h-full flex-col space-y-4 p-5 ${
        task.completed ? "!border-[var(--pixel-primary)]" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-[var(--pixel-subtext)]">Missão {index + 1}</p>
          <h3 className="mt-1 text-xl font-extrabold">{task.title}</h3>
          <p className="mt-1 text-base text-[var(--pixel-subtext)]">{task.mission}</p>
        </div>
        <label className="-m-2 grid h-11 w-11 flex-none cursor-pointer place-items-center">
          <input
            aria-label={`Concluir ${task.title}`}
            type="checkbox"
            checked={Boolean(task.completed)}
            onChange={(e) => onToggle(task.id, e.target.checked)}
            className="h-7 w-7 accent-[var(--pixel-primary)]"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className={CHIP_CLASS}>+{getTaskXpByDifficulty(difficulty)} XP</span>
        <span className={CHIP_CLASS}>{DIFFICULTY_LABEL[difficulty]}</span>
        <span className={CHIP_CLASS}>{task.service}</span>
      </div>

      {task.analogy && (
        <p className="rounded-2xl bg-[var(--pixel-muted)] p-3 text-base leading-relaxed">
          {task.analogy}
        </p>
      )}

      {task.steps.length > 0 && (
        <PixelButton
          variant="ghost"
          aria-expanded={showHints}
          onClick={() => setShowHints((value) => !value)}
          className="!mt-auto self-start"
        >
          {showHints ? "Ocultar dicas" : "Ver dicas"}
        </PixelButton>
      )}

      {showHints && (
        <ol className="list-decimal space-y-2 pl-6 text-base">
          {task.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
    </PixelCard>
  );
}
