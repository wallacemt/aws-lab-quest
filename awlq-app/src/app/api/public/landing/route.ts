import { APP_VERSION } from "@/lib/app-version";
import { cacheGet, cacheSet, CACHE_KEYS } from "@/lib/cache";
import { listActiveCertificationPresets } from "@/lib/certification-service";
import { LEVELS } from "@/lib/levels";
import { prisma } from "@/lib/prisma";
import { getPublicLandingReviews, LANDING_FEATURES } from "@/lib/public-landing";

const CACHE_TTL_SECONDS = 300;

function landingHeaders() {
  const headers = new Headers();
  const origin = process.env.LANDING_ORIGIN?.trim();
  if (origin && origin !== "*") {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}

async function loadLandingData() {
  const [
    presets,
    questions,
    simulados,
    users,
    achievements,
    releases,
    reviews,
    library,
    flashcards,
  ] = await Promise.all([
    listActiveCertificationPresets(),
    prisma.studyQuestion.count({ where: { active: true } }),
    prisma.simuladoPack.count({ where: { active: true } }),
    prisma.user.count({ where: { accessStatus: "approved", active: true } }),
    prisma.achievement.findMany({
      where: { active: true },
      orderBy: [{ displayOrder: "asc" }, { code: "asc" }],
      select: { code: true, name: true, description: true, rarity: true, imageUrl: true },
    }),
    prisma.changelogRelease.findMany({
      where: { published: true, releasedAt: { not: null } },
      orderBy: [{ releasedAt: "desc" }, { githubId: "desc" }],
      take: 3,
      select: {
        tagName: true,
        releasedAt: true,
        entries: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          take: 5,
          select: { category: true, text: true },
        },
      },
    }),
    getPublicLandingReviews(),
    prisma.libraryContent.findMany({
      where: { published: true },
      orderBy: [{ accessCount: "desc" }, { createdAt: "desc" }],
      take: 8,
      select: {
        id: true,
        type: true,
        title: true,
        description: true,
        category: true,
        authorName: true,
        accessCount: true,
      },
    }),
    // Deck padrão global (não há cards de usuários aqui): só frente, verso e serviço.
    prisma.flashcardTemplate.findMany({
      where: { awsService: { active: true } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: 6,
      select: { id: true, front: true, back: true, awsService: { select: { name: true } } },
    }),
  ]);

  const certifications = presets.map(({ code, name, examLevel, badgeImageUrl }) => ({
    code,
    name,
    examLevel,
    badgeImageUrl,
  }));

  return {
    certifications,
    stats: { questions, simulados, users, certifications: certifications.length },
    levels: LEVELS.map(({ number, name, min, max, tone }, index) => ({
      number,
      name,
      min,
      max: index === LEVELS.length - 1 ? null : max,
      tone,
    })),
    achievements,
    library,
    flashcards: flashcards.map(({ id, front, back, awsService }) => ({
      id,
      front,
      back,
      service: awsService.name,
    })),
    ...reviews,
    changelog: releases.flatMap(({ tagName, releasedAt, entries }) =>
      releasedAt ? [{ version: tagName, releasedAt: releasedAt.toISOString(), entries }] : [],
    ),
  };
}

export async function GET() {
  const key = CACHE_KEYS.publicLanding();
  let data = await cacheGet<Awaited<ReturnType<typeof loadLandingData>>>(key);
  // Uma entrada v2 anterior à inclusão das avaliações ainda pode estar no cache.
  if (!data?.reviews || !data.reviewsSummary || !data.library || !data.flashcards) {
    data = await loadLandingData();
    await cacheSet(key, data, CACHE_TTL_SECONDS);
  }

  const headers = landingHeaders();
  // A remoção invalida o Redis. Evita cópias adicionais em caches HTTP.
  headers.set("Cache-Control", "no-store");
  return Response.json(
    {
      version: APP_VERSION,
      features: LANDING_FEATURES,
      ...data,
    },
    { headers },
  );
}

export function OPTIONS() {
  const headers = landingHeaders();
  headers.set("Allow", "GET, HEAD, OPTIONS");
  if (headers.has("Access-Control-Allow-Origin")) {
    headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
  }
  return new Response(null, { status: 204, headers });
}
