import type { NextRequest } from "next/server";
import { reviewSelect } from "@/features/reviews/server/review-select";
import { REVIEW_STATUSES } from "@/features/reviews/types";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const PAGE_SIZE = 20;

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const statusParam = params.get("status");
  const status = REVIEW_STATUSES.find((value) => value === statusParam);
  const page = Number(params.get("page") ?? "1");
  if (
    (statusParam !== null && !status) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 1_000_000
  ) {
    return Response.json({ error: "Filtro ou página inválida." }, { status: 400 });
  }

  const where = status ? { status } : {};
  const [reviews, total] = await Promise.all([
    prisma.appReview.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        ...reviewSelect,
        featured: true,
        updatedAt: true,
        user: { select: { username: true } },
      },
    }),
    prisma.appReview.count({ where }),
  ]);
  return Response.json({ reviews, total, pageSize: PAGE_SIZE });
}
