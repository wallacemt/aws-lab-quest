"use client";

import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";

const LAB_TEXT_LIMIT = 25000;
const FIELD_CLASS =
  "mt-2 w-full rounded-xl border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-2 text-base font-normal text-[var(--pixel-text)]";

export function SetupPanel({
  onGenerate,
  theme,
  labText,
  onThemeChange,
  onLabTextChange,
  loading,
  disabled,
}: {
  onGenerate: (theme: string, labText: string) => Promise<void>;
  theme: string;
  labText: string;
  onThemeChange: (value: string) => void;
  onLabTextChange: (value: string) => void;
  loading: boolean;
  disabled?: boolean;
}) {
  const isNearLimit = labText.length >= LAB_TEXT_LIMIT * 0.9;

  return (
    <PixelCard className="space-y-5 p-6">
      <label className="block text-base font-bold">
        Tema das missões
        <input
          className={`min-h-11 ${FIELD_CLASS}`}
          placeholder="Música, games, futebol, anime..."
          value={theme}
          onChange={(e) => onThemeChange(e.target.value)}
          disabled={disabled}
        />
      </label>
      <label className="block text-base font-bold">
        <span className="flex items-center justify-between gap-3">
          Texto do lab
          <span
            className={`text-sm tabular-nums ${
              isNearLimit ? "text-[var(--pixel-danger)]" : "text-[var(--pixel-subtext)]"
            }`}
          >
            {labText.length} de {LAB_TEXT_LIMIT}
          </span>
        </span>
        <textarea
          className={`min-h-64 ${FIELD_CLASS}`}
          placeholder="Cole o enunciado completo, com objetivos e etapas."
          value={labText}
          onChange={(e) => onLabTextChange(e.target.value)}
          maxLength={LAB_TEXT_LIMIT}
          disabled={disabled}
        />
      </label>
      <PixelButton
        disabled={loading || disabled}
        className="min-h-12 w-full"
        onClick={() => void onGenerate(theme.trim(), labText.trim())}
      >
        {loading ? "Criando a quest..." : "Criar quest"}
      </PixelButton>
    </PixelCard>
  );
}
