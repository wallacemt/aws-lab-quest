import { NextRequest, NextResponse } from "next/server";
import { withAdminAudit } from "@/features/audit/server/with-admin-audit";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { invalidateCertificationsCache } from "@/lib/certification-service";

type RouteContext = { params: Promise<{ certificationId: string }> };

async function findLatestExamGuideUpload(certificationId: string) {
  return prisma.adminUploadedFile.findFirst({
    where: { certificationPresetId: certificationId, uploadType: "EXAM_GUIDE" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fileName: true,
      createdAt: true,
      uploadedBy: { select: { name: true, email: true } },
    },
  });
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const adminCheck = await requireAdmin(request);
  if (!adminCheck.ok) return adminCheck.response;

  const { certificationId } = await params;

  const certification = await prisma.certificationPreset.findUnique({
    where: { id: certificationId },
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      examMinutes: true,
      passingScorePercent: true,
      active: true,
      displayOrder: true,
      badgeImageUrl: true,
      examGuide: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { questions: true, userProfiles: true } },
      simuladoPacks: {
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, questionCount: true, difficultyScore: true, active: true },
      },
      questions: { select: { performance: { select: { correctRate: true, flaggedForReview: true } } } },
      weakAreaReports: {
        orderBy: { analyzedAt: "desc" },
        take: 1,
        select: { id: true, windowDays: true, sessionsAnalyzed: true, weakAreas: true, analyzedAt: true },
      },
    },
  });

  if (!certification) {
    return NextResponse.json({ error: "Certificacao nao encontrada." }, { status: 404 });
  }

  const latestExamGuideUpload = await findLatestExamGuideUpload(certification.id);
  const { examGuide, questions, weakAreaReports, ...cert } = certification;
  const performances = questions.flatMap(({ performance }) => performance ? [performance] : []);

  return NextResponse.json({
    ...cert,
    questionPerformance: {
      averageCorrectRate: performances.length
        ? performances.reduce((sum, performance) => sum + performance.correctRate, 0) / performances.length
        : null,
      flaggedForReviewCount: performances.filter((performance) => performance.flaggedForReview).length,
    },
    latestWeakAreaReport: weakAreaReports[0] ?? null,
    hasExamGuide: Boolean(examGuide && examGuide.trim().length > 0),
    latestExamGuideUpload,
  });
}

const MAX_NAME_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 500;

export const PATCH = withAdminAudit("certifications/[certificationId]", async (request: NextRequest, { params }: RouteContext) => {
  const adminCheck = await requireAdmin(request);
  if (!adminCheck.ok) return adminCheck.response;

  const { certificationId } = await params;

  let body: {
    name?: string;
    description?: string;
    examMinutes?: number;
    passingScorePercent?: number;
    active?: boolean;
    displayOrder?: number;
    badgeImageUrl?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalido." }, { status: 400 });
  }

  const existing = await prisma.certificationPreset.findUnique({ where: { id: certificationId } });
  if (!existing) {
    return NextResponse.json({ error: "Certificacao nao encontrada." }, { status: 404 });
  }

  const data: {
    name?: string;
    description?: string;
    examMinutes?: number;
    passingScorePercent?: number;
    active?: boolean;
    displayOrder?: number;
    badgeImageUrl?: string | null;
  } = {};

  if (body.name !== undefined) {
    const trimmed = body.name.trim();
    if (!trimmed || trimmed.length > MAX_NAME_LENGTH) {
      return NextResponse.json({ error: `Nome deve ter entre 1 e ${MAX_NAME_LENGTH} caracteres.` }, { status: 422 });
    }
    data.name = trimmed;
  }

  if (body.description !== undefined) {
    const trimmed = body.description.trim();
    if (!trimmed || trimmed.length > MAX_DESCRIPTION_LENGTH) {
      return NextResponse.json(
        { error: `Descricao deve ter entre 1 e ${MAX_DESCRIPTION_LENGTH} caracteres.` },
        { status: 422 },
      );
    }
    data.description = trimmed;
  }

  if (body.examMinutes !== undefined) {
    if (!Number.isFinite(body.examMinutes) || body.examMinutes <= 0) {
      return NextResponse.json({ error: "examMinutes deve ser um numero maior que 0." }, { status: 422 });
    }
    data.examMinutes = Math.floor(body.examMinutes);
  }

  if (body.passingScorePercent !== undefined) {
    if (!Number.isInteger(body.passingScorePercent) || body.passingScorePercent < 1 || body.passingScorePercent > 100) {
      return NextResponse.json({ error: "Nota de corte deve ser um numero inteiro entre 1 e 100." }, { status: 422 });
    }
    data.passingScorePercent = body.passingScorePercent;
  }

  if (body.active !== undefined) data.active = Boolean(body.active);

  if (body.badgeImageUrl !== undefined) {
    if (body.badgeImageUrl !== null && typeof body.badgeImageUrl !== "string") {
      return NextResponse.json({ error: "badgeImageUrl invalido." }, { status: 422 });
    }
    const url = body.badgeImageUrl?.trim() ?? "";
    if (url) {
      try { new URL(url); } catch { return NextResponse.json({ error: "badgeImageUrl invalido." }, { status: 422 }); }
    }
    data.badgeImageUrl = url || null;
  }

  if (body.displayOrder !== undefined) {
    if (!Number.isFinite(body.displayOrder)) {
      return NextResponse.json({ error: "displayOrder deve ser um numero." }, { status: 422 });
    }
    data.displayOrder = Math.floor(body.displayOrder);
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nenhum campo para atualizar." }, { status: 400 });
  }

  const certification = await prisma.certificationPreset.update({
    where: { id: certificationId },
    data,
  });

  // The public /api/certifications listing is cached — invalidate so name/active/
  // displayOrder edits are visible immediately instead of waiting out the TTL.
  await invalidateCertificationsCache();

  return NextResponse.json({ certification });
});
