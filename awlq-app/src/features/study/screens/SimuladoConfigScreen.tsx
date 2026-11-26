"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { SimuladoStartForm } from "@/features/study/components/SimuladoStartForm";

export function SimuladoConfigScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const packId = searchParams.get("packId");
  const packName = searchParams.get("packName");
  const examMinutes = Number(searchParams.get("examMinutes") ?? 90) || 90;
  if (!packId) return <main className="mx-auto max-w-2xl p-4"><PixelCard className="space-y-4"><p className="font-[var(--font-body)] text-sm text-[var(--pixel-text)]">Nenhum simulado selecionado. Volte e escolha um pacote para configurar.</p><PixelButton onClick={() => router.push("/simulado")}>Voltar para Simulados</PixelButton></PixelCard></main>;
  return <main className="mx-auto max-w-3xl space-y-4 p-4"><PixelCard className="space-y-1"><p className="font-mono text-[10px] uppercase text-[var(--pixel-primary)]">Configurar Simulado</p><h1 className="font-[var(--font-body)] text-xl text-[var(--pixel-text)]">{packName ?? "Ambiente de prova real"}</h1><p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">Escolha como quer ser avaliado e como o tempo deve se comportar antes de iniciar.</p></PixelCard><SimuladoStartForm variant="page" packId={packId} examMinutes={examMinutes} onCancel={() => router.push("/simulado")} /></main>;
}
