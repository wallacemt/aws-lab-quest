import { NextRequest, NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/user-auth";
import { getOrCreateActiveJourney, resolveJourneyFilter } from "@/lib/certification-journey";
import { cacheGetOrSet, CACHE_KEYS, CACHE_TTL } from "@/lib/cache";
import { applyLabRewards } from "@/lib/lab-rewards";
import { getTaskXpByDifficulty } from "@/lib/levels";
import { prisma } from "@/lib/prisma";
import { Task } from "@/lib/types";
import { applyWeightedXp, listXpWeightsByActivity, resolveXpWeight } from "@/lib/xp-weights";

function normalizeTaskSnapshot(tasks: unknown): Task[] {
  if (!Array.isArray(tasks)) {
    return [];
  }

  return tasks
    .map((task, index) => {
      const candidate = (task ?? {}) as Partial<Task>;
      return {
        id: typeof candidate.id === "number" ? candidate.id : index + 1,
        title: String(candidate.title ?? `Missao ${index + 1}`),
        mission: String(candidate.mission ?? "Conclua esta etapa do laboratorio."),
        service: String(candidate.service ?? "AWS"),
        analogy: String(candidate.analogy ?? ""),
        steps: Array.isArray(candidate.steps) ? candidate.steps.map((step) => String(step)) : [],
        difficulty:
          candidate.difficulty === "easy" ||
          candidate.difficulty === "medium" ||
          candidate.difficulty === "hard"
            ? candidate.difficulty
            : "medium",
        completed: Boolean(candidate.completed),
      };
    })
    .slice(0, 20);
}

export async function GET(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const history = await cacheGetOrSet(
    CACHE_KEYS.userQuestHistory(auth.user.id),
    async () => {
      const journeyId = await resolveJourneyFilter(auth.user.id);
      return prisma.questHistory.findMany({
        where: { userId: auth.user.id, journeyId },
        orderBy: { completedAt: "desc" },
        take: 50,
      });
    },
    CACHE_TTL.USER_HISTORY,
  );

  return NextResponse.json({ history });
}

export async function POST(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const body = (await request.json()) as {
    title?: string;
    theme?: string;
    xp?: number;
    tasksCount?: number;
    taskSnapshot?: unknown;
    sourceLabText?: string;
    completedAt?: string;
    certification?: string;
    userName?: string;
  };

  if (!body.title || !body.theme || !body.tasksCount || !body.completedAt) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const taskSnapshot = normalizeTaskSnapshot(body.taskSnapshot);
  const completedTasks = taskSnapshot.filter((task) => task.completed);
  const taskBase = completedTasks.length > 0 ? completedTasks : taskSnapshot;

  // LSF-2026-008: ignore client-supplied XP when no tasks are present; prevents
  // leaderboard manipulation via empty taskSnapshot + inflated xp field.
  // LSF-2026-014: tasksCount is capped to the normalizeTaskSnapshot limit (20).
  let computedXp = taskBase.length > 0 ? 0 : 0; // always recomputed below when tasks exist
  if (taskBase.length > 0) {
    const weights = await listXpWeightsByActivity("LAB");

    computedXp = taskBase.reduce((total, task) => {
      const difficulty = task.difficulty ?? "medium";
      const baseXp = getTaskXpByDifficulty(difficulty);
      const weight = resolveXpWeight(weights, {
        activityType: "LAB",
        topic: task.service,
        difficulty,
      });

      return total + applyWeightedXp(baseXp, weight);
    }, 0);
  }

  const activeJourney = await getOrCreateActiveJourney(auth.user.id);

  const item = await prisma.questHistory.create({
    data: {
      userId: auth.user.id,
      title: body.title,
      theme: body.theme,
      xp: computedXp,
      tasksCount: Math.max(1, Math.min(20, Math.round(body.tasksCount))), // LSF-2026-014: cap range
      taskSnapshot,
      sourceLabText: body.sourceLabText ? String(body.sourceLabText).slice(0, 30000) : null,
      completedAt: new Date(body.completedAt),
      certification: body.certification ?? "",
      userName: body.userName ?? auth.user.name,
      journeyId: activeJourney.id,
    },
  });

  const rewards = await applyLabRewards(auth.user.id, item);

  return NextResponse.json({ item, ...rewards }, { status: 201 });
}
