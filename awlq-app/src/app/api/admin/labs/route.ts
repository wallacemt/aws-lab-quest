import { NextRequest, NextResponse } from "next/server";
import { withAdminAudit } from "@/features/audit/server/with-admin-audit";
import { labDiagramSchema } from "@/features/labs/lib/lab-diagram";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const query = request.nextUrl.searchParams;
  const search = query.get("q")?.trim();
  const status = query.get("status");
  const difficulty = query.get("difficulty");
  const certification = query.get("certification");
  const labs = await prisma.lab.findMany({
    where: {
      ...(status && ["draft", "published", "archived"].includes(status)
        ? { status: status as "draft" | "published" | "archived" }
        : {}),
      ...(difficulty && ["easy", "medium", "hard"].includes(difficulty)
        ? { difficulty: difficulty as "easy" | "medium" | "hard" }
        : {}),
      ...(certification ? { certifications: { has: certification } } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { slug: { contains: search, mode: "insensitive" as const } },
              { summary: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    include: { _count: { select: { progress: true } } },
    orderBy: [{ updatedAt: "desc" }],
  });
  return NextResponse.json({ labs });
}

export const POST = withAdminAudit("labs", async (request: NextRequest) => {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Corpo JSON inválido." }, { status: 400 });
  }
  const problems = validateLab(body);
  if (problems.length)
    return NextResponse.json({ error: "Dados inválidos.", problems }, { status: 400 });
  const lab = await prisma.lab.create({
    data: {
      slug: String(body.slug),
      title: String(body.title),
      summary: String(body.summary),
      difficulty: body.difficulty as "easy" | "medium" | "hard",
      estimatedMinutes: Number(body.estimatedMinutes),
      estimatedCost: String(body.estimatedCost),
      certifications: body.certifications as string[],
      services: body.services as string[],
      diagram: body.diagram as object,
      body: String(body.body),
      source: body.source === "ai" ? "ai" : "admin",
      status: "draft",
    },
  });
  return NextResponse.json({ lab }, { status: 201 });
});

export function validateLab(body: Record<string, unknown>): string[] {
  const problems: string[] = [];
  for (const key of ["slug", "title", "summary", "estimatedCost", "body"])
    if (typeof body[key] !== "string" || !String(body[key]).trim())
      problems.push(`Campo obrigatório inválido: ${key}.`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(body.slug ?? ""))) problems.push("Slug inválido.");
  if (!["easy", "medium", "hard"].includes(String(body.difficulty)))
    problems.push("Dificuldade inválida.");
  if (!Number.isInteger(body.estimatedMinutes) || Number(body.estimatedMinutes) < 1)
    problems.push("Duração estimada inválida.");
  if (
    !Array.isArray(body.certifications) ||
    !body.certifications.every((x) => typeof x === "string")
  )
    problems.push("Certificações inválidas.");
  if (!Array.isArray(body.services) || !body.services.every((x) => typeof x === "string"))
    problems.push("Serviços inválidos.");
  const diagram = labDiagramSchema.safeParse(body.diagram);
  if (!diagram.success)
    problems.push(
      `Diagrama inválido: ${diagram.error.issues.map((issue) => issue.message).join(" ")}`,
    );
  return problems;
}
