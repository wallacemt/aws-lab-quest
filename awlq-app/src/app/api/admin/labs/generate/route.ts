import { NextRequest, NextResponse } from "next/server";
import { withAdminAudit } from "@/features/audit/server/with-admin-audit";
import { labDiagramSchema } from "@/features/labs/lib/lab-diagram";
import { requireAdmin } from "@/lib/admin-auth";
import { callAIWithTokenLimit, extractJsonObject } from "@/lib/ai";
import { findLabBodyProblems } from "@/features/labs/lib/lab-body";
import { prisma } from "@/lib/prisma";
import { validateLab } from "../route";

export const POST = withAdminAudit("labs/generate", async (request: NextRequest) => {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  let input: { services?: unknown; certification?: unknown; difficulty?: unknown };
  try {
    input = (await request.json()) as typeof input;
  } catch {
    return NextResponse.json({ error: "Corpo JSON inválido." }, { status: 400 });
  }
  if (
    !Array.isArray(input.services) ||
    !input.services.length ||
    !input.services.every((x) => typeof x === "string") ||
    typeof input.certification !== "string" ||
    !["easy", "medium", "hard"].includes(String(input.difficulty))
  )
    return NextResponse.json(
      { error: "Informe serviços, certificação e dificuldade válidos." },
      { status: 400 },
    );
  const prompt = `Crie um lab AWS completo em português brasileiro usando os serviços ${input.services.join(", ")}, para certificação ${input.certification}, dificuldade ${input.difficulty}. Responda somente JSON com slug, title, summary, difficulty, estimatedMinutes (inteiro), estimatedCost, certifications (array de códigos), services (array), diagram (nodes/groups/edges conforme schema habitual de arquitetura AWS) e body Markdown com ## Objetivo, ## Pré-requisitos, ao menos duas ## Etapa: <título> contendo ### Console, ### CLI e ### Conferir, ## Limpeza com ### Console e ### CLI, e ## Fontes. O slug deve ser kebab-case.`;
  try {
    const raw = await callAIWithTokenLimit(prompt, "LAB_GENERATION", 12000);
    const json = extractJsonObject(raw);
    if (!json)
      return NextResponse.json(
        { error: "A IA retornou conteúdo que não contém um objeto JSON válido." },
        { status: 502 },
      );
    let generated: Record<string, unknown>;
    try {
      generated = JSON.parse(json) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "A IA retornou JSON malformado." }, { status: 502 });
    }
    generated.source = "ai";
    const validation = validateLab(generated);
    const bodyProblems =
      typeof generated.body === "string" ? findLabBodyProblems(generated.body) : [];
    const diagram = labDiagramSchema.safeParse(generated.diagram);
    const problems = [...validation, ...bodyProblems];
    if (!diagram.success && !problems.some((problem) => problem.startsWith("Diagrama inválido:")))
      problems.push(
        `Diagrama inválido: ${diagram.error.issues.map((issue) => issue.message).join(" ")}`,
      );
    if (problems.length)
      return NextResponse.json(
        { error: "A IA retornou um lab inválido.", problems },
        { status: 502 },
      );
    const lab = await prisma.lab.create({
      data: {
        slug: String(generated.slug),
        title: String(generated.title),
        summary: String(generated.summary),
        difficulty: generated.difficulty as "easy" | "medium" | "hard",
        estimatedMinutes: Number(generated.estimatedMinutes),
        estimatedCost: String(generated.estimatedCost),
        certifications: generated.certifications as string[],
        services: generated.services as string[],
        diagram: generated.diagram as object,
        body: String(generated.body),
        source: "ai",
        status: "draft",
        createdByUserId: auth.userId,
      },
    });
    return NextResponse.json(
      { lab, message: "Lab gerado como rascunho. Revise antes de publicar." },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao gerar lab.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("nao configurada") ? 503 : 502 },
    );
  }
});
