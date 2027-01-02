import { NextRequest, NextResponse } from "next/server";
import { withAdminAudit } from "@/features/audit/server/with-admin-audit";
import { findLabBodyProblems } from "@/features/labs/lib/lab-body";
import { labDiagramSchema } from "@/features/labs/lib/lab-diagram";
import { REQUIRED_LAB_SLUG } from "@/features/labs/lib/labs";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { validateLab } from "../route";

type Context = { params: Promise<{ labId: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const { labId } = await params;
  const lab = await prisma.lab.findUnique({
    where: { id: labId },
    include: { _count: { select: { progress: true } } },
  });
  return lab
    ? NextResponse.json({ lab })
    : NextResponse.json({ error: "Lab não encontrado." }, { status: 404 });
}

export const PUT = withAdminAudit(
  "labs/[labId]",
  async (request: NextRequest, { params }: Context) => {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;
    const { labId } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Corpo JSON inválido." }, { status: 400 });
    }
    const existing = await prisma.lab.findUnique({ where: { id: labId } });
    if (!existing) return NextResponse.json({ error: "Lab não encontrado." }, { status: 404 });
    if (
      existing.slug === REQUIRED_LAB_SLUG &&
      body.slug !== undefined &&
      body.slug !== REQUIRED_LAB_SLUG
    )
      return NextResponse.json(
        { error: "O lab obrigatório não pode ser renomeado." },
        { status: 400 },
      );
    const merged = { ...existing, ...body } as Record<string, unknown>;
    const problems = validateLab(merged);
    if (problems.length)
      return NextResponse.json({ error: "Dados inválidos.", problems }, { status: 400 });
    const lab = await prisma.lab.update({
      where: { id: labId },
      data: {
        slug: String(merged.slug),
        title: String(merged.title),
        summary: String(merged.summary),
        difficulty: merged.difficulty as "easy" | "medium" | "hard",
        estimatedMinutes: Number(merged.estimatedMinutes),
        estimatedCost: String(merged.estimatedCost),
        certifications: merged.certifications as string[],
        services: merged.services as string[],
        diagram: merged.diagram as object,
        body: String(merged.body),
      },
    });
    return NextResponse.json({ lab });
  },
);

export const PATCH = withAdminAudit(
  "labs/[labId]",
  async (request: NextRequest, { params }: Context) => {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;
    const { labId } = await params;
    let body: { action?: string };
    try {
      body = (await request.json()) as { action?: string };
    } catch {
      return NextResponse.json({ error: "Corpo JSON inválido." }, { status: 400 });
    }
    const lab = await prisma.lab.findUnique({ where: { id: labId } });
    if (!lab) return NextResponse.json({ error: "Lab não encontrado." }, { status: 404 });
    if (lab.slug === REQUIRED_LAB_SLUG && body.action !== "publish")
      return NextResponse.json(
        { error: "O lab obrigatório não pode ser arquivado ou despublicado." },
        { status: 400 },
      );
    if (body.action === "publish") {
      const diagram = labDiagramSchema.safeParse(lab.diagram);
      const problems = [
        ...findLabBodyProblems(lab.body),
        ...(!diagram.success
          ? [`Diagrama inválido: ${diagram.error.issues.map((issue) => issue.message).join(" ")}`]
          : []),
      ];
      if (problems.length)
        return NextResponse.json(
          { error: "Este lab não pode ser publicado.", problems },
          { status: 400 },
        );
      const updated = await prisma.lab.update({
        where: { id: labId },
        data: { status: "published", publishedAt: new Date() },
      });
      return NextResponse.json({ lab: updated });
    }
    if (body.action === "archive" || body.action === "unpublish") {
      const updated = await prisma.lab.update({
        where: { id: labId },
        data: { status: body.action === "archive" ? "archived" : "draft", publishedAt: null },
      });
      return NextResponse.json({ lab: updated });
    }
    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  },
);

export const DELETE = withAdminAudit(
  "labs/[labId]",
  async (request: NextRequest, { params }: Context) => {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;
    const { labId } = await params;
    const lab = await prisma.lab.findUnique({
      where: { id: labId },
      include: { _count: { select: { progress: true } } },
    });
    if (!lab) return NextResponse.json({ error: "Lab não encontrado." }, { status: 404 });
    if (lab.slug === REQUIRED_LAB_SLUG)
      return NextResponse.json(
        { error: "O lab obrigatório não pode ser removido." },
        { status: 400 },
      );
    if (lab._count.progress > 0) {
      const archived = await prisma.lab.update({
        where: { id: labId },
        data: { status: "archived", publishedAt: null },
      });
      return NextResponse.json({
        lab: archived,
        archived: true,
        message: "O lab tem progresso associado e foi arquivado para preservar o XP e o histórico.",
      });
    }
    await prisma.lab.delete({ where: { id: labId } });
    return NextResponse.json({ ok: true, archived: false, message: "Lab removido." });
  },
);
