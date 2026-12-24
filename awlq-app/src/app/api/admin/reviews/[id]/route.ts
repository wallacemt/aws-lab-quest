import type { NextRequest } from "next/server";
import { withAdminAudit } from "@/features/audit/server/with-admin-audit";
import { requireAdmin } from "@/lib/admin-auth";
import { cacheDel, CACHE_KEYS } from "@/lib/cache";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = withAdminAudit(
  "reviews/[id]",
  async (request: NextRequest, { params }: RouteContext) => {
    const auth = await requireAdmin(request);
    if (!auth.ok) return auth.response;

    const { id } = await params;
    const body: unknown = await request.json().catch(() => null);
    const { action, updatedAt } = (body ?? {}) as Record<string, unknown>;
    if (
      action !== "approve" &&
      action !== "reject" &&
      action !== "feature" &&
      action !== "unfeature"
    ) {
      return Response.json({ error: "Ação de moderação inválida." }, { status: 400 });
    }
    const revision = new Date(typeof updatedAt === "string" ? updatedAt : NaN);
    if (Number.isNaN(revision.getTime())) {
      return Response.json({ error: "Informe a versão da avaliação exibida." }, { status: 400 });
    }

    const approval = action === "approve";
    const rejection = action === "reject";
    const requiresPublishedReview = !approval && !rejection;
    const { count } = await prisma.appReview.updateMany({
      // Modera somente a versão que o administrador leu.
      where: {
        id,
        updatedAt: revision,
        ...(requiresPublishedReview ? { status: "approved" } : {}),
        ...(!rejection ? { publicConsent: true } : {}),
      },
      data: {
        ...(approval ? { status: "approved" } : {}),
        ...(rejection ? { status: "rejected", featured: false } : {}),
        ...(requiresPublishedReview ? { featured: action === "feature" } : {}),
        moderatedById: auth.userId,
        moderatedAt: new Date(),
      },
    });

    if (!count) {
      return Response.json(
        {
          error: "A avaliação mudou ou não está disponível para esta ação. Atualize a lista.",
        },
        { status: 409 },
      );
    }

    await cacheDel(CACHE_KEYS.publicLanding());
    return new Response(null, { status: 204 });
  },
);
