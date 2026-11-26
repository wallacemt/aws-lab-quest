import type { JornadaStage } from "@/features/jornada/components/JornadaMap";

export function canStartStage(stage: JornadaStage, index: number, currentStageIndex: number): boolean {
  return !stage.completed && index === currentStageIndex;
}
