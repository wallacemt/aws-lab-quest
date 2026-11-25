import { NextRequest, NextResponse } from "next/server";
import { getUserAchievementSummary } from "@/lib/achievements";
import { requireApprovedUser } from "@/lib/user-auth";
import { resolveJourneyFilter } from "@/lib/certification-journey";
import { cacheGetOrSet, CACHE_KEYS, CACHE_TTL } from "@/lib/cache";
import { prisma } from "@/lib/prisma";
import { hydrateSnapshot, projectSnapshotForViewer } from "@/lib/study-snapshot";

const QUEST_SELECT = {
  id: true,
  title: true,
  theme: true,
  xp: true,
  tasksCount: true,
  taskSnapshot: true,
  sourceLabText: true,
  completedAt: true,
  certification: true,
  userName: true,
} as const;

const STUDY_SELECT = {
  id: true,
  sessionType: true,
  title: true,
  certificationCode: true,
  gainedXp: true,
  scorePercent: true,
  correctAnswers: true,
  totalQuestions: true,
  durationSeconds: true,
  answersSnapshot: true,
  completedAt: true,
  pack: { select: { name: true, artworkUrl: true } },
} as const;

export async function GET(request: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const { userId } = await params;
  const fullHistory = request.nextUrl.searchParams.get("fullHistory") === "true";

  if (fullHistory) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        profile: { select: { leaderboardVisible: true } },
      },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Owners always see their own history regardless of leaderboard opt-out.
    // The 403 only applies when a *different* authenticated user requests the
    // full history of someone who opted out of public visibility.
    const isOwner = auth.user.id === userId;
    if (!isOwner && user.profile?.leaderboardVisible === false) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // This public/leaderboard-facing history is account-wide by default (same
    // as the leaderboard's own XP sum and achievements — see issue #56). Only
    // the owner can narrow it to one specific (possibly archived) journey via
    // an explicit ?journeyId=, e.g. a future "Minhas Jornadas" browser.
    const requestedJourneyId = isOwner ? request.nextUrl.searchParams.get("journeyId") : null;
    const journeyId = requestedJourneyId ? await resolveJourneyFilter(userId, requestedJourneyId) : undefined;

    const [labHistory, studyHistoryRaw] = await Promise.all([
      prisma.questHistory.findMany({
        where: { userId, journeyId },
        orderBy: { completedAt: "desc" },
        select: QUEST_SELECT,
      }),
      prisma.studySessionHistory.findMany({
        where: { userId, anonymized: false, journeyId },
        orderBy: { completedAt: "desc" },
        select: STUDY_SELECT,
      }),
    ]);

    const questionIds = studyHistoryRaw.flatMap((session) => Array.isArray(session.answersSnapshot)
      ? (session.answersSnapshot as Array<{ questionId?: unknown }>).flatMap((answer) => typeof answer.questionId === "string" ? [answer.questionId] : [])
      : []);
    const snapshotQuestions = questionIds.length ? await prisma.studyQuestion.findMany({
      where: { id: { in: questionIds } },
      select: { id: true, statement: true, questionType: true, topic: true, optionA: true, optionB: true, optionC: true, optionD: true, optionE: true, correctOption: true, correctOptions: true },
    }) : [];
    const viewer = isOwner ? "owner" : "public";
    const studyHistory = studyHistoryRaw.map((s) => ({
      ...s,
      answersSnapshot: Array.isArray(s.answersSnapshot)
        ? projectSnapshotForViewer(hydrateSnapshot(s.answersSnapshot as Array<Record<string, unknown> & { questionId: string }>, snapshotQuestions), viewer)
        : s.answersSnapshot,
      pack: undefined,
      packName: s.pack?.name ?? null,
      packArtworkUrl: s.pack?.artworkUrl ?? null,
    }));

    return NextResponse.json({ labHistory, studyHistory });
  }

  async function buildProfileData(journeyId: string | undefined) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        username: true,
        createdAt: true,
        profile: {
          select: {
            avatarUrl: true,
            certification: true,
            favoriteTheme: true,
            leaderboardVisible: true,
          },
        },
      },
    });

    if (!user) return null;

    // User opted out of public visibility — return minimal stub
    if (user.profile?.leaderboardVisible === false) {
      return {
        user: {
          id: user.id,
          name: "Usuário Privado",
          username: null,
          createdAt: user.createdAt,
          avatarUrl: null,
          certification: "",
          favoriteTheme: "",
        },
        stats: { totalXp: 0, labsCompleted: 0 },
        history: [],
        studyHistory: [],
        achievements: { items: [], unlockedCount: 0 },
        certBadges: [],
        isPrivate: true,
      };
    }

    const [labStats, studyStats, history, studyHistory, achievements, certBadges] = await Promise.all([
      prisma.questHistory.aggregate({
        where: { userId, journeyId },
        _sum: { xp: true },
        _count: { id: true },
      }),
      prisma.studySessionHistory.aggregate({
        where: { userId, anonymized: false, journeyId },
        _sum: { gainedXp: true },
        _count: { id: true },
      }),
      prisma.questHistory.findMany({
        where: { userId, journeyId },
        orderBy: { completedAt: "desc" },
        take: 10,
        select: QUEST_SELECT,
      }),
      prisma.studySessionHistory.findMany({
        where: { userId, anonymized: false, journeyId },
        orderBy: { completedAt: "desc" },
        take: 8,
        select: { id: true, sessionType: true, title: true, certificationCode: true, gainedXp: true, scorePercent: true, correctAnswers: true, totalQuestions: true, completedAt: true },
      }),
      // Achievements/cert badges stay account-wide across journeys (see issue #56).
      getUserAchievementSummary(userId),
      prisma.userCertBadge.findMany({
        where: { userId },
        orderBy: { earnedAt: "asc" },
        select: {
          id: true,
          badgeUrl: true,
          earnedAt: true,
          certificationPreset: { select: { code: true, name: true, badgeImageUrl: true } },
        },
      }),
    ]);

    return {
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        createdAt: user.createdAt,
        avatarUrl: user.profile?.avatarUrl ?? "/default-avatar.png",
        certification: user.profile?.certification ?? "",
        favoriteTheme: user.profile?.favoriteTheme ?? "",
      },
      stats: {
        totalXp: (labStats._sum.xp ?? 0) + (studyStats._sum.gainedXp ?? 0),
        labsCompleted: labStats._count.id,
      },
      history,
      studyHistory,
      achievements,
      certBadges,
    };
  }

  const isOwner = auth.user.id === userId;
  const requestedJourneyId = isOwner ? request.nextUrl.searchParams.get("journeyId") : null;

  // This public/leaderboard-facing profile is account-wide by default (same
  // as the leaderboard's own XP sum and achievements — see issue #56).
  // Browsing a specific (possibly archived) journey is an explicit, infrequent
  // owner action — skip the cache rather than teach every invalidation call
  // site about journey-scoped keys for a rarely-hit path.
  const profileData = requestedJourneyId
    ? await buildProfileData(await resolveJourneyFilter(userId, requestedJourneyId))
    : await cacheGetOrSet(
        CACHE_KEYS.userPublicProfile(userId),
        async () => buildProfileData(undefined),
        CACHE_TTL.USER_PUBLIC_PROFILE,
      );

  if (!profileData) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json(profileData);
}
