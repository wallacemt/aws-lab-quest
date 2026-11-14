import type { SimulatedExamSession, SimuladoDraft } from "@/lib/types";

export type ActiveSimuladoSession = { session: SimulatedExamSession; draft: SimuladoDraft | null };

export async function fetchActiveSimuladoSession(): Promise<ActiveSimuladoSession | null> {
  const response = await fetch("/api/simulado/session");
  if (!response.ok) throw new Error("Não foi possível restaurar o simulado.");
  const data = (await response.json()) as { session: ActiveSimuladoSession | null };
  return data.session;
}

export async function saveActiveSimuladoSession(payload: ActiveSimuladoSession): Promise<void> {
  const response = await fetch("/api/simulado/session", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Não foi possível salvar o simulado.");
}

export async function deleteActiveSimuladoSession(): Promise<void> {
  await fetch("/api/simulado/session", { method: "DELETE" });
}
