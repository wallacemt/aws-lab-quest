import type { SimuladoConfig } from "@/features/study/components/SimuladoStartForm";

export type SimuladoPreset = SimuladoConfig & { id: string; name: string };

export async function listSimuladoPresets(): Promise<SimuladoPreset[]> {
  const response = await fetch("/api/user/simulado-presets");
  if (!response.ok) throw new Error("Não foi possível carregar presets.");
  const result = await response.json();
  return result.presets;
}

export async function createSimuladoPreset(input: SimuladoConfig & { name: string }): Promise<SimuladoPreset> {
  const response = await fetch("/api/user/simulado-presets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "Não foi possível salvar.");
  return result.preset;
}
