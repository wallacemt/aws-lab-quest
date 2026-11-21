import { prisma } from "../prisma.js";
import { logger } from "../shared/logger.js";
import { getEmbedding, toVectorLiteral } from "../embedding.js";
import {
  questionGenerationQueue,
  feedbackAnalysisQueue,
  sourceFetchQueue,
  emailSendQueue,
  behavioralEmailQueue,
  flashcardGenerationQueue,
  kcGenerationQueue,
  mentorComputeQueue,
  changelogFetchQueue,
  newsFetchQueue,
  trailIllustrationQueue,
  trailReviewQueue,
  dailyQuizQueue,
  weeklyChallengeQueue,
  flashcardSummaryQueue,
  type FlashcardSummaryJobData,
} from "../queues/index.js";
import { config } from "../config.js";
import { extractExamGuideSection } from "./blueprint-parser.js";
import { backfillQuestionDomains } from "./domain-backfill.js";
import type { WorkerTrigger } from "@prisma/client";

// Atomically claims one unprocessed trigger via SELECT ... FOR UPDATE SKIP LOCKED,
// marking it processed in the same statement. With a single worker instance a
// plain findFirst+update was fine, but awlq-worker now runs 2 replicas and each
// has its own 30s poller — two replicas racing on the same findFirst would both
// pick up the same still-unprocessed trigger (the in-memory `running` guard in
// startTriggerPoller only prevents overlap within one process). This claim makes
// the row-level lock in Postgres the single source of truth instead.
async function claimNextTrigger(): Promise<WorkerTrigger | null> {
  const rows = await prisma.$queryRaw<WorkerTrigger[]>`
    UPDATE "WorkerTrigger"
    SET processed = true, "processedAt" = NOW()
    WHERE id = (
      SELECT id FROM "WorkerTrigger"
      WHERE processed = false
        AND ("scheduledFor" IS NULL OR "scheduledFor" <= NOW())
      ORDER BY "createdAt" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING *
  `;
  return rows[0] ?? null;
}

async function processOneTrigger(): Promise<void> {
  const trigger = await claimNextTrigger();

  if (!trigger) return;

  logger.info({ action: trigger.action, id: trigger.id }, "Processing WorkerTrigger");

  try {
    switch (trigger.action) {
      case "backfill-question-domains": {
        await backfillQuestionDomains(trigger.certificationPresetId ?? undefined);
        break;
      }

      case "generate": {
        const certs = trigger.certificationPresetId
          ? await prisma.certificationPreset.findMany({
              where: { id: trigger.certificationPresetId, active: true },
              select: {
                id: true, code: true, name: true, examLevel: true, examGuide: true,
                blueprintDomains: {
                  where: { active: true },
                  select: { id: true, domainName: true, weightPercent: true, subTopics: true },
                },
              },
            })
          : await prisma.certificationPreset.findMany({
              where: { active: true },
              select: {
                id: true, code: true, name: true, examLevel: true, examGuide: true,
                blueprintDomains: {
                  where: { active: true },
                  select: { id: true, domainName: true, weightPercent: true, subTopics: true },
                },
              },
            });

        for (const cert of certs) {
          if (cert.blueprintDomains.length === 0) {
            logger.warn({ certificationPresetId: cert.id }, "question-generation: skipped, no active ExamBlueprintDomain");
            continue;
          }
          const domains = cert.blueprintDomains.map((d) => ({
                  id: d.id,
                  domainName: d.domainName,
                  weightPercent: d.weightPercent,
                  subTopics: Array.isArray(d.subTopics) ? (d.subTopics as string[]) : [],
                  examGuideSection: extractExamGuideSection(cert.examGuide ?? "", d.domainName),
                }));

          await questionGenerationQueue.add(
            `manual-generate-${cert.code}`,
            {
              certificationPresetId: cert.id,
              certificationCode: cert.code,
              certificationName: cert.name,
              examLevel: cert.examLevel,
              triggerType: "manual",
              domains,
              targetCount: 20,
            },
            { priority: 1 }
          );
        }
        break;
      }

      // Fired by the admin duplicate-resolution flow when a retired near-duplicate
      // question had no suitable active replacement for its topic/difficulty band.
      case "generate-targeted-questions": {
        const payload = trigger.payload as { topic?: string; difficulty?: string; count?: number } | null;
        if (!trigger.certificationPresetId || !payload?.topic) {
          logger.warn({ triggerId: trigger.id }, "generate-targeted-questions trigger missing certificationPresetId or topic");
          break;
        }
        const cert = await prisma.certificationPreset.findUnique({
          where: { id: trigger.certificationPresetId },
          select: { id: true, code: true, name: true, examLevel: true, examGuide: true, blueprintDomains: { where: { active: true }, select: { id: true, domainName: true, weightPercent: true, subTopics: true } } },
        });
        if (!cert) {
          logger.warn({ triggerId: trigger.id }, "generate-targeted-questions trigger has unknown certificationPresetId");
          break;
        }
        if (cert.blueprintDomains.length === 0) {
          logger.warn({ certificationPresetId: cert.id }, "question-generation: skipped, no active ExamBlueprintDomain");
          break;
        }
        await questionGenerationQueue.add(
          `targeted-${cert.code}-${payload.topic}`,
          {
            certificationPresetId: cert.id,
            certificationCode: cert.code,
            certificationName: cert.name,
            examLevel: cert.examLevel,
            triggerType: "manual",
            domains: cert.blueprintDomains.map((domain, index) => ({
              id: domain.id,
              domainName: domain.domainName,
              weightPercent: domain.weightPercent,
              subTopics: Array.isArray(domain.subTopics) ? (domain.subTopics as string[]) : [],
              examGuideSection: extractExamGuideSection(cert.examGuide ?? "", domain.domainName, cert.blueprintDomains[index + 1]?.domainName),
            })),
            targetCount: payload.count ?? 5,
            difficulty: (payload.difficulty as "easy" | "medium" | "hard" | undefined) ?? "medium",
          },
          { priority: 1 },
        );
        break;
      }

      // One-off backfill for StudyQuestion rows created before pgvector embeddings
      // existed. Embeddings run locally (CPU inference, no API/rate limit), so
      // this just processes everything with embedding IS NULL in batches.
      case "backfill-embeddings": {
        const rows = await prisma.$queryRaw<{ id: string; statement: string }[]>`
          SELECT id, statement FROM "StudyQuestion" WHERE embedding IS NULL LIMIT 5000
        `;
        logger.info({ count: rows.length }, "backfill-embeddings: starting batch");
        let done = 0;
        for (const row of rows) {
          try {
            const embedding = await getEmbedding(row.statement);
            if (embedding) {
              await prisma.$executeRaw`UPDATE "StudyQuestion" SET embedding = ${toVectorLiteral(embedding)}::vector WHERE id = ${row.id}`;
              done++;
            }
          } catch (err) {
            logger.warn({ err, questionId: row.id }, "backfill-embeddings: failed for question");
          }
        }
        logger.info({ done, total: rows.length }, "backfill-embeddings: batch complete");
        if (rows.length === 5000) {
          await prisma.workerTrigger.create({ data: { action: "backfill-embeddings", source: "manual" } });
        }
        break;
      }

      case "analyze-feedback": {
        const certs = trigger.certificationPresetId
          ? await prisma.certificationPreset.findMany({
              where: { id: trigger.certificationPresetId, active: true },
              select: { id: true, code: true },
            })
          : await prisma.certificationPreset.findMany({
              where: { active: true },
              select: { id: true, code: true },
            });

        for (const cert of certs) {
          await feedbackAnalysisQueue.add("manual-feedback", {
            certificationPresetId: cert.id,
            certificationCode: cert.code,
            windowDays: config.worker.weakAreaWindowDays,
          });
        }
        break;
      }

      case "fetch-sources": {
        const sources = await prisma.ingestionSource.findMany({
          where: {
            active: true,
            ...(trigger.certificationPresetId
              ? { certificationPresetId: trigger.certificationPresetId }
              : {}),
          },
          select: { id: true, url: true, certificationPreset: { select: { code: true } } },
        });

        for (const src of sources) {
          await sourceFetchQueue.add(
            "manual-fetch",
            {
              ingestionSourceId: src.id,
              url: src.url,
              certificationCode: src.certificationPreset?.code ?? "UNKNOWN",
              force: true,
            },
            { priority: 5 }
          );
        }
        break;
      }

      case "quality-scan": {
        // Enqueue via performance-compute which will then flag
        const { performanceComputeQueue } = await import("../queues/index.js");
        await performanceComputeQueue.add("manual-quality-scan", {
          certificationPresetId: trigger.certificationPresetId ?? undefined,
          forceRecompute: true,
        });
        break;
      }

      case "email-send": {
        const payload = trigger.payload as {
          templateId?: string;
          subject?: string;
          html?: string;
          targetMode?: string;
          userId?: string;
          userIds?: string[];
        } | null;
        const hasTemplate = Boolean(payload?.templateId);
        const hasRawContent = Boolean(payload?.subject && payload?.html);
        if (hasTemplate || hasRawContent) {
          await emailSendQueue.add("admin-email-send", {
            templateId: payload?.templateId,
            subject: payload?.subject,
            html: payload?.html,
            targetMode: (payload?.targetMode ?? "all-users") as "all-users" | "single-user" | "specific-users",
            userId: payload?.userId,
            userIds: payload?.userIds,
          });
        } else {
          logger.warn({ triggerId: trigger.id }, "email-send trigger missing templateId or subject+html payload");
        }
        break;
      }

      case "behavioral-email-analysis": {
        await behavioralEmailQueue.add("manual-behavioral-analysis", { mode: "analyze" }, { priority: 1 });
        break;
      }

      case "generate-flashcards": {
        const payload = trigger.payload as { userId?: string; sinceSessionId?: string } | null;
        if (payload?.userId) {
          await flashcardGenerationQueue.add(
            `flashcards-${payload.userId}`,
            { userId: payload.userId, sinceSessionId: payload.sinceSessionId },
          );
        } else {
          logger.warn({ triggerId: trigger.id }, "generate-flashcards trigger missing userId payload");
        }
        break;
      }

      case "generate-kc": {
        const payload = trigger.payload as {
          requestId?: string;
          userId?: string;
          certificationPresetId?: string;
          serviceCode?: string;
          topic?: string;
          difficulty?: string;
          count?: number;
        } | null;
        if (payload?.requestId && payload.userId) {
          await kcGenerationQueue.add(
            `kc-${payload.requestId}`,
            {
              requestId: payload.requestId,
              userId: payload.userId,
              certificationPresetId: payload.certificationPresetId,
              serviceCode: payload.serviceCode,
              topic: payload.topic,
              difficulty: (payload.difficulty ?? "hard") as "easy" | "medium" | "hard" | "nightmare",
              count: payload.count ?? 10,
            },
            // On-demand KC generation is user-facing: run before scheduled background jobs (ADR-KC-02).
            { priority: 1 },
          );
        } else {
          logger.warn({ triggerId: trigger.id }, "generate-kc trigger missing requestId or userId");
        }
        break;
      }

      case "compute-mentor": {
        const payload = trigger.payload as { userId?: string } | null;
        if (payload?.userId) {
          await mentorComputeQueue.add(`mentor-${payload.userId}`, { userId: payload.userId });
        } else {
          logger.warn({ triggerId: trigger.id }, "compute-mentor trigger missing userId payload");
        }
        break;
      }

      case "changelog-fetch": {
        await changelogFetchQueue.add("manual-changelog-fetch", { manual: true }, { priority: 1 });
        break;
      }

      case "news-fetch": {
        const payload = trigger.payload as { sourceId?: string } | null;
        await newsFetchQueue.add("manual-news-fetch", { sourceId: payload?.sourceId }, { priority: 1 });
        break;
      }

      // Reuses the same idempotent seedDailyQuiz() the cron runs — no-ops if today's
      // quiz already exists, so this is safe to fire even if a quiz is already seeded.
      case "daily-quiz-seed": {
        await dailyQuizQueue.add("manual-daily-quiz-seed", {}, { priority: 1 });
        break;
      }

      case "generate-trail-illustration": {
        const payload = trigger.payload as { stageId?: string } | null;
        if (payload?.stageId) {
          await trailIllustrationQueue.add(`trail-illustration-${payload.stageId}`, { stageId: payload.stageId });
        } else {
          logger.warn({ triggerId: trigger.id }, "generate-trail-illustration trigger missing stageId");
        }
        break;
      }

      case "weekly-challenge-force": {
        const payload = trigger.payload as { mode?: "open" | "close" } | null;
        if (payload?.mode === "open" || payload?.mode === "close") {
          await weeklyChallengeQueue.add(`manual-weekly-challenge-${payload.mode}`, { mode: payload.mode }, { priority: 1 });
        } else {
          logger.warn({ triggerId: trigger.id }, "weekly-challenge-force trigger missing valid mode");
        }
        break;
      }

      case "review-trail-explain": {
        const payload = trigger.payload as { stageId?: string } | null;
        if (payload?.stageId) {
          await trailReviewQueue.add(`trail-review-${payload.stageId}`, { stageId: payload.stageId });
        } else {
          logger.warn({ triggerId: trigger.id }, "review-trail-explain trigger missing stageId");
        }
        break;
      }

      // Issue #77 / F5.3: enqueues the AI summary job for a flashcard created
      // from a question whose statement didn't fit `front` unedited.
      case "summarize-flashcard": {
        const payload = trigger.payload as Partial<FlashcardSummaryJobData> | null;
        if (payload?.flashcardId && payload.userId && payload.questionId && typeof payload.interimFront === "string") {
          await flashcardSummaryQueue.add(
            `flashcard-summary-${payload.flashcardId}`,
            {
              flashcardId: payload.flashcardId,
              userId: payload.userId,
              questionId: payload.questionId,
              interimFront: payload.interimFront,
            },
            { jobId: `flashcard-summary-${payload.flashcardId}`, priority: 1 },
          );
        } else {
          logger.warn({ triggerId: trigger.id }, "summarize-flashcard trigger missing fields");
        }
        break;
      }

      default:
        logger.warn({ action: trigger.action }, "Unknown WorkerTrigger action");
    }
  } catch (err) {
    logger.error({ err, triggerId: trigger.id }, "Failed to process WorkerTrigger");
  }
}

export function startTriggerPoller(): NodeJS.Timeout {
  logger.info("WorkerTrigger poller started");

  // Guards against overlapping ticks: most actions just enqueue a job and
  // return fast, but a long-running one (e.g. backfill-embeddings) can take
  // minutes — without this, setInterval fires again mid-run and picks up the
  // same still-unprocessed trigger, running it concurrently with itself.
  let running = false;
  const interval = setInterval(() => {
    if (running) return;
    running = true;
    processOneTrigger()
      .catch((err) => logger.error({ err }, "Trigger poller iteration error"))
      .finally(() => {
        running = false;
      });
  }, config.worker.triggerPollIntervalMs);

  return interval;
}
