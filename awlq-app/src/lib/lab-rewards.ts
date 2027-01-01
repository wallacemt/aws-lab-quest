import { syncAndGetNewAchievements } from "@/lib/achievements";
import { cacheDel, CACHE_KEYS } from "@/lib/cache";
import { getLevel } from "@/lib/levels";
import { prisma } from "@/lib/prisma";
import { publishLeaderboardUpdatedEvent } from "@/lib/realtime-events";

/**
 * O que acontece depois que um registro de lab entra no histórico: badges de nível,
 * conquistas, ranking e caches. Vale para a quest colada e para o lab do catálogo.
 */
export async function applyLabRewards(userId: string, item: { id: string; xp: number }) {
  // Recalculate total XP and persist all earned badges up to current level.
  const totals = await prisma.questHistory.aggregate({
    where: { userId },
    _sum: { xp: true },
  });
  const currentLevel = getLevel(totals._sum.xp ?? 0);

  const eligibleBadges = await prisma.levelBadge.findMany({
    where: { level: { lte: currentLevel.number } },
    select: { id: true },
  });

  if (eligibleBadges.length > 0) {
    await prisma.$transaction(
      eligibleBadges.map((badge) =>
        prisma.userBadge.upsert({
          where: { userId_badgeId: { userId, badgeId: badge.id } },
          create: { userId, badgeId: badge.id },
          update: {},
        }),
      ),
    );
  }

  const [prevQuestXp, prevStudyXp] = await Promise.all([
    prisma.questHistory.aggregate({
      where: { userId, id: { not: item.id } },
      _sum: { xp: true },
    }),
    prisma.studySessionHistory.aggregate({ where: { userId }, _sum: { gainedXp: true } }),
  ]);
  const prevXp = (prevQuestXp._sum.xp ?? 0) + (prevStudyXp._sum.gainedXp ?? 0);
  const newXp = prevXp + item.xp;
  const syncSince = new Date();

  void publishLeaderboardUpdatedEvent({ userId, source: "LAB", gainedXp: item.xp });

  const [newAchievements] = await Promise.all([
    syncAndGetNewAchievements(userId, syncSince),
    cacheDel(
      CACHE_KEYS.userQuestHistory(userId),
      CACHE_KEYS.userPublicProfile(userId),
      CACHE_KEYS.userAchievements(userId),
      CACHE_KEYS.leaderboard(),
    ),
  ]);

  return { prevXp, newXp, newAchievements };
}
