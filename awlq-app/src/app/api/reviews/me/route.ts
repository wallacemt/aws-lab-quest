import type { NextRequest } from "next/server";
import { reviewSelect } from "@/features/reviews/server/review-select";
import { REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH } from "@/features/reviews/types";
import { cacheDel, CACHE_KEYS } from "@/lib/cache";
import { sanitizeUserText } from "@/lib/input-validation";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireApprovedUser } from "@/lib/user-auth";

export async function GET(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const review = await prisma.appReview.findUnique({
    where: { userId: auth.user.id },
    select: reviewSelect,
  });
  return Response.json({ review });
}

export async function PUT(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Envie uma avaliação válida." }, { status: 400 });
  }

  const { rating, text, publicConsent } = body as Record<string, unknown>;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return Response.json({ error: "Escolha uma nota de 1 a 5 estrelas." }, { status: 400 });
  }
  if (publicConsent !== true) {
    return Response.json(
      { error: "Autorize a publicação para enviar sua avaliação." },
      { status: 400 },
    );
  }

  const cleanText = typeof text === "string" ? sanitizeUserText(text) : "";
  if (cleanText.length < REVIEW_MIN_LENGTH || cleanText.length > REVIEW_MAX_LENGTH) {
    return Response.json(
      {
        error: `Escreva entre ${REVIEW_MIN_LENGTH} e ${REVIEW_MAX_LENGTH} caracteres.`,
      },
      { status: 400 },
    );
  }
  if (/[<>]/.test(cleanText)) {
    return Response.json(
      { error: "Escreva sua avaliação em texto simples, sem HTML." },
      { status: 400 },
    );
  }

  const rateLimit = await checkRateLimit(auth.user.id, "reviews:write", 5, 60);
  if (rateLimit) return rateLimit;

  const content = { rating, text: cleanText, publicConsent };
  const review = await prisma.appReview.upsert({
    where: { userId: auth.user.id },
    create: { userId: auth.user.id, ...content },
    update: {
      ...content,
      status: "pending",
      featured: false,
      moderatedAt: null,
      moderatedById: null,
    },
    select: reviewSelect,
  });

  await cacheDel(CACHE_KEYS.publicLanding());
  return Response.json({ review });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  await prisma.appReview.deleteMany({ where: { userId: auth.user.id } });
  await cacheDel(CACHE_KEYS.publicLanding());
  return new Response(null, { status: 204 });
}
