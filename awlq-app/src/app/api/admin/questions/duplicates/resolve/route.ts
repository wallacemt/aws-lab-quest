import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { withAdminAudit } from "@/features/audit/server/with-admin-audit";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const SIMILARITY_THRESHOLD = 0.8;
// Lowered from 0.90: the "Neo" pack test found real paraphrased duplicates
// (same scenario, different company/sector names) scoring as low as 0.80
// cosine with the local all-MiniLM-L6-v2 model — 0.90 missed most of them.
const EMBEDDING_SIMILARITY_THRESHOLD = 0.8;

type Body = {
  certificationCode?: string;
  dryRun?: boolean;
};

type CandidateRow = {
  id: string;
  topic: string;
  difficulty: string;
  certificationPresetId: string | null;
  createdAt: Date;
  totalAttempts: number;
  discriminationIndex: number;
};

type SimilarPair = { id1: string; id2: string };

type Retirement = { id: string; keeperId: string };

type PackReplacement = {
  packId: string;
  packQuestionId: string;
  oldQuestionId: string;
  newQuestionId: string | null;
};

type Shortfall = { certificationPresetId: string; topic: string; difficulty: string; count: number };

async function buildPlan(certificationCode: string) {
  const pairs = await prisma.$queryRaw<SimilarPair[]>`
    SELECT q1.id AS id1, q2.id AS id2
    FROM "StudyQuestion" q1
    JOIN "StudyQuestion" q2 ON q1.id < q2.id
    LEFT JOIN "CertificationPreset" cp1 ON q1."certificationPresetId" = cp1.id
    LEFT JOIN "CertificationPreset" cp2 ON q2."certificationPresetId" = cp2.id
    WHERE q1.active AND q2.active
      AND (
        similarity(
          LOWER(REGEXP_REPLACE(q1.statement, '\s+', ' ', 'g')),
          LOWER(REGEXP_REPLACE(q2.statement, '\s+', ' ', 'g'))
        ) > ${SIMILARITY_THRESHOLD}
        OR (q1.embedding IS NOT NULL AND q2.embedding IS NOT NULL
            AND 1 - (q1.embedding <=> q2.embedding) > ${EMBEDDING_SIMILARITY_THRESHOLD})
      )
      ${certificationCode ? Prisma.sql`AND (cp1.code = ${certificationCode} OR cp2.code = ${certificationCode})` : Prisma.empty}
  `;

  // Union-find to group transitive duplicate pairs into clusters.
  const parent = new Map<string, string>();
  function find(id: string): string {
    if (!parent.has(id)) parent.set(id, id);
    const p = parent.get(id)!;
    if (p === id) return id;
    const root = find(p);
    parent.set(id, root);
    return root;
  }
  function union(a: string, b: string) {
    parent.set(find(a), find(b));
  }
  for (const pair of pairs) union(pair.id1, pair.id2);

  const clusterIds = new Set<string>();
  for (const pair of pairs) {
    clusterIds.add(pair.id1);
    clusterIds.add(pair.id2);
  }
  if (clusterIds.size === 0) {
    return { retirements: [] as Retirement[], packReplacements: [] as PackReplacement[], shortfalls: [] as Shortfall[] };
  }

  const clusters = new Map<string, string[]>();
  for (const id of clusterIds) {
    const root = find(id);
    if (!clusters.has(root)) clusters.set(root, []);
    clusters.get(root)!.push(id);
  }

  const candidates = await prisma.studyQuestion.findMany({
    where: { id: { in: Array.from(clusterIds) } },
    select: {
      id: true,
      topic: true,
      difficulty: true,
      certificationPresetId: true,
      createdAt: true,
      performance: { select: { totalAttempts: true, discriminationIndex: true } },
    },
  });
  const byId = new Map<string, CandidateRow>(
    candidates.map((c) => [
      c.id,
      {
        id: c.id,
        topic: c.topic,
        difficulty: c.difficulty,
        certificationPresetId: c.certificationPresetId,
        createdAt: c.createdAt,
        totalAttempts: c.performance?.totalAttempts ?? 0,
        discriminationIndex: c.performance?.discriminationIndex ?? 0,
      },
    ]),
  );

  const retirements: Retirement[] = [];
  for (const ids of clusters.values()) {
    if (ids.length < 2) continue;
    const rows = ids.map((id) => byId.get(id)).filter((r): r is CandidateRow => Boolean(r));
    if (rows.length < 2) continue;
    // Keeper: most answered (most reliable signal), tie-break by discrimination, then oldest.
    const keeper = rows.reduce((best, r) => {
      if (r.totalAttempts !== best.totalAttempts) return r.totalAttempts > best.totalAttempts ? r : best;
      if (r.discriminationIndex !== best.discriminationIndex) return r.discriminationIndex > best.discriminationIndex ? r : best;
      return r.createdAt < best.createdAt ? r : best;
    });
    for (const r of rows) {
      if (r.id !== keeper.id) retirements.push({ id: r.id, keeperId: keeper.id });
    }
  }

  const retiredIds = retirements.map((r) => r.id);
  if (retiredIds.length === 0) {
    return { retirements, packReplacements: [] as PackReplacement[], shortfalls: [] as Shortfall[] };
  }

  const impactedPackQuestions = await prisma.simuladoPackQuestion.findMany({
    where: { questionId: { in: retiredIds } },
    select: {
      id: true,
      packId: true,
      questionId: true,
      pack: { select: { questions: { select: { questionId: true } } } },
    },
  });

  const packReplacements: PackReplacement[] = [];
  const shortfallMap = new Map<string, Shortfall>();

  for (const pq of impactedPackQuestions) {
    const retiredQuestion = byId.get(pq.questionId);
    if (!retiredQuestion || !retiredQuestion.certificationPresetId) {
      packReplacements.push({ packId: pq.packId, packQuestionId: pq.id, oldQuestionId: pq.questionId, newQuestionId: null });
      continue;
    }

    const excludeIds = new Set([...pq.pack.questions.map((q) => q.questionId), ...retiredIds]);
    const replacement = await prisma.studyQuestion.findFirst({
      where: {
        active: true,
        certificationPresetId: retiredQuestion.certificationPresetId,
        topic: retiredQuestion.topic,
        difficulty: retiredQuestion.difficulty as never,
        id: { notIn: Array.from(excludeIds) },
      },
      select: { id: true },
    });

    if (replacement) {
      packReplacements.push({ packId: pq.packId, packQuestionId: pq.id, oldQuestionId: pq.questionId, newQuestionId: replacement.id });
    } else {
      packReplacements.push({ packId: pq.packId, packQuestionId: pq.id, oldQuestionId: pq.questionId, newQuestionId: null });
      const key = `${retiredQuestion.certificationPresetId}|${retiredQuestion.topic}|${retiredQuestion.difficulty}`;
      const existing = shortfallMap.get(key);
      if (existing) existing.count += 1;
      else
        shortfallMap.set(key, {
          certificationPresetId: retiredQuestion.certificationPresetId,
          topic: retiredQuestion.topic,
          difficulty: retiredQuestion.difficulty,
          count: 1,
        });
    }
  }

  return { retirements, packReplacements, shortfalls: Array.from(shortfallMap.values()) };
}

export const POST = withAdminAudit("questions/duplicates/resolve", async (request: NextRequest) => {
  const adminCheck = await requireAdmin(request);
  if (!adminCheck.ok) return adminCheck.response;

  const body = (await request.json().catch(() => ({}))) as Body;
  const certificationCode = body.certificationCode?.trim() ?? "";
  const dryRun = body.dryRun !== false; // default true — mutation requires an explicit dryRun: false

  const plan = await buildPlan(certificationCode);

  if (dryRun) {
    return NextResponse.json({
      dryRun: true,
      retireCount: plan.retirements.length,
      packReplacementsFound: plan.packReplacements.filter((p) => p.newQuestionId).length,
      packReplacementsMissing: plan.packReplacements.filter((p) => !p.newQuestionId).length,
      shortfalls: plan.shortfalls,
      plan,
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    for (const r of plan.retirements) {
      await tx.studyQuestion.update({
        where: { id: r.id },
        data: { active: false, flaggedAt: new Date(), flaggedReason: `duplicate_of:${r.keeperId}` },
      });
    }
    for (const pr of plan.packReplacements) {
      if (pr.newQuestionId) {
        await tx.simuladoPackQuestion.update({
          where: { id: pr.packQuestionId },
          data: { questionId: pr.newQuestionId },
        });
      }
    }
    const triggers = await Promise.all(
      plan.shortfalls.map((s) =>
        tx.workerTrigger.create({
          data: {
            action: "generate-targeted-questions",
            source: "manual",
            certificationPresetId: s.certificationPresetId,
            payload: { topic: s.topic, difficulty: s.difficulty, count: Math.max(s.count, 5) },
          },
        }),
      ),
    );
    return { triggerCount: triggers.length };
  });

  return NextResponse.json({
    dryRun: false,
    retired: plan.retirements.length,
    packsUpdated: plan.packReplacements.filter((p) => p.newQuestionId).length,
    generationBatchesQueued: result.triggerCount,
    shortfalls: plan.shortfalls,
  });
});
