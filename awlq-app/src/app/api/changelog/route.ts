import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedUser } from "@/lib/user-auth";
import { NextRequest } from "next/server";

/**
 * GET /api/changelog
 * Returns published releases and the current user's unread state.
 */
export async function GET(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const profile = await prisma.userProfile.findUnique({
    where: { userId: auth.user.id },
    select: { changelogSeenAt: true },
  });
  const latest = await prisma.changelogRelease.findFirst({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (new URL(request.url).searchParams.get("summary") === "1") {
    return NextResponse.json({
      hasUnread: Boolean(
        latest && (!profile?.changelogSeenAt || latest.createdAt > profile.changelogSeenAt),
      ),
    });
  }
  const releases = await prisma.changelogRelease.findMany({
    where: { published: true },
    orderBy: { releasedAt: "desc" },
    include: {
      entries: {
        orderBy: { createdAt: "asc" },
        select: { id: true, category: true, text: true },
      },
    },
  });

  return NextResponse.json({
    releases,
    hasUnread: Boolean(
      latest && (!profile?.changelogSeenAt || latest.createdAt > profile.changelogSeenAt),
    ),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;
  await prisma.userProfile.upsert({
    where: { userId: auth.user.id },
    create: { userId: auth.user.id, changelogSeenAt: new Date() },
    update: { changelogSeenAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
