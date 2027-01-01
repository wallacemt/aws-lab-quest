"use client";

import { Nimbo } from "@/components/town/Nimbo";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";

export function CelebrationScreen({
  open,
  xp,
  theme,
  onDoAnotherLab,
  onBackHome,
}: {
  open: boolean;
  xp: number;
  theme: string;
  onDoAnotherLab: () => void;
  onBackHome: () => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quest-complete"
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
    >
      <PixelCard className="flex w-full max-w-lg flex-col items-center gap-3 p-8 text-center">
        <Nimbo pose="trophy" size={148} />
        <h2 id="quest-complete" className="font-[family-name:var(--font-display)] text-4xl">
          Quest completa
        </h2>
        <p className="text-lg">Você ganhou {xp} XP.</p>
        <p className="text-base text-[var(--pixel-subtext)]">Tema: {theme}</p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
          <PixelButton onClick={onDoAnotherLab}>Fazer outro lab</PixelButton>
          <PixelButton variant="ghost" onClick={onBackHome}>
            Voltar ao início
          </PixelButton>
        </div>
      </PixelCard>
    </div>
  );
}
