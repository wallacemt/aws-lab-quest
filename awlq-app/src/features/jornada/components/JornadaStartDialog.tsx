"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import { PixelDialog } from "@/components/ui/pixel-dialog";
import { SimuladoStartForm } from "@/features/study/components/SimuladoStartForm";
import type { JornadaStage } from "@/features/jornada/components/JornadaMap";

type Props = { stage: JornadaStage | null; examMinutes: number; onClose: () => void };

export function JornadaStartDialog({ stage, examMinutes, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  if (!stage) return null;
  const inventoryId = "jornada-stage-inventory";
  return <PixelDialog open title={`FASE ${stage.stageNumber} · ${stage.isBoss ? "BOSS" : "PREPARAR"}`} dismissible={!busy} onOpenChange={(open) => { if (!open && !busy) onClose(); }} describedBy={inventoryId}>
    <div className="mb-4 space-y-2 border-b-2 border-[var(--pixel-border)] pb-4">
      {stage.isBoss && <span className="inline-flex items-center gap-1 border border-yellow-500 px-2 py-1 font-mono text-[10px] uppercase text-yellow-300"><Zap size={12} />Boss</span>}
      <h2 className="font-mono text-sm uppercase text-[var(--pixel-text)]">{stage.narrative.stageName}</h2>
      <p id={inventoryId} className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">{stage.packName} · {stage.questionCount} questões · Prova oficial: {examMinutes} min</p>
    </div>
    <SimuladoStartForm key={stage.packId} variant="dialog" packId={stage.packId} examMinutes={examMinutes} onCancel={onClose} onBusyChange={setBusy} />
  </PixelDialog>;
}
