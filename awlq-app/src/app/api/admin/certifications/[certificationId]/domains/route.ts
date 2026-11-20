import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ certificationId: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  const adminCheck = await requireAdmin(request);
  if (!adminCheck.ok) return adminCheck.response;

  const { certificationId: id } = await params;
  const certification = await prisma.certificationPreset.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!certification) {
    return NextResponse.json({ error: "Certificacao nao encontrada." }, { status: 404 });
  }

  const [domains, counts, unassignedCount] = await Promise.all([
    prisma.examBlueprintDomain.findMany({
      where: { certificationPresetId: id },
      orderBy: { weightPercent: "desc" },
      select: { id: true, domainName: true, weightPercent: true },
    }),
    prisma.studyQuestion.groupBy({
      by: ["domainId"],
      where: { certificationPresetId: id, domainId: { not: null } },
      _count: { id: true },
    }),
    prisma.studyQuestion.count({ where: { certificationPresetId: id, domainId: null } }),
  ]);
  const countByDomain = new Map(counts.map(({ domainId, _count }) => [domainId, _count.id]));

  return NextResponse.json({
    domains: domains.map((domain) => ({ ...domain, questionCount: countByDomain.get(domain.id) ?? 0 })),
    unassignedCount,
  });
}
