import { NextRequest, NextResponse } from "next/server";
import { withAdminAudit } from "@/features/audit/server/with-admin-audit";
import { MAX_IMPORT_BYTES } from "@/lib/question-import";
import { createSimuladoPack, isJourneyNarrative } from "@/lib/simulado-pack-create";

// Importa um simulado inteiro (metadados + jornada do herói + questões) em uma única chamada JSON.
// Só valida o que é obrigatório aqui; auth admin, validação das questões e transação ficam em createSimuladoPack.
export const POST = withAdminAudit("simulado-packs/import", async (request: NextRequest) => {
  const source = await request.text();
  if (new TextEncoder().encode(source).length > MAX_IMPORT_BYTES) return NextResponse.json({ error: "Payload excede 2 MB" }, { status: 413 });
  let body: Record<string, unknown>;
  try { body = JSON.parse(source); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  if (!Array.isArray(body.questions) || !body.questions.length) return NextResponse.json({ error: "questions é obrigatório" }, { status: 400 });
  if (!isJourneyNarrative(body.journeyNarrative)) return NextResponse.json({ error: "journeyNarrative obrigatória: informe stageName, storyText e awsContext" }, { status: 400 });
  if (typeof body.difficultyScore !== "number") return NextResponse.json({ error: "difficultyScore obrigatório (1 a 10)" }, { status: 400 });

  return createSimuladoPack(new NextRequest(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify({ ...body, questionIds: [] }),
  }));
});
