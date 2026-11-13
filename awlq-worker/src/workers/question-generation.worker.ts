import { Worker } from "bullmq";
import { connection, QuestionGenerationJobData } from "../queues/index.js";
import { prisma } from "../prisma.js";
import { generateAndPersistQuestions } from "../services/question-builder.js";
import { logger } from "../shared/logger.js";
import { extractExamGuideSection } from "../services/blueprint-parser.js";

export function createQuestionGenerationWorker(): Worker {
  return new Worker<QuestionGenerationJobData>(
    "question-generation",
    async (job) => {
      const data = job.data;

      const domains = await prisma.examBlueprintDomain.findMany({
        where: { certificationPresetId: data.certificationPresetId, active: true },
        select: { id: true, domainName: true, weightPercent: true, subTopics: true },
      });
      if (domains.length === 0) {
        logger.warn({ certificationPresetId: data.certificationPresetId }, "question-generation: skipped, no active ExamBlueprintDomain");
        return;
      }
      const cert = await prisma.certificationPreset.findUnique({
        where: { id: data.certificationPresetId },
        select: { examGuide: true, examLevel: true },
      });
      const guide = cert?.examGuide ?? "";

      logger.info(
        {
          cert: data.certificationCode,
          trigger: data.triggerType,
          target: data.targetCount,
          domains: domains.length,
        },
        "question-generation: starting"
      );

      const result = await generateAndPersistQuestions({
        certificationPresetId: data.certificationPresetId,
        certificationCode: data.certificationCode,
        certificationName: data.certificationName,
        domains: domains.map((domain, index) => ({
          id: domain.id,
          domainName: domain.domainName,
          weightPercent: domain.weightPercent,
          subTopics: Array.isArray(domain.subTopics) ? (domain.subTopics as string[]) : [],
          examGuideSection: extractExamGuideSection(guide, domain.domainName, domains[index + 1]?.domainName),
        })),
        examLevel: cert?.examLevel ?? null,
        totalTarget: data.targetCount,
        difficulty: data.difficulty,
        triggerType: data.triggerType,
        weakAreaFilter: data.weakAreaFilter,
      });

      if (result.savedCount > 0) {
        const sources = await prisma.ingestionSource.findMany({
          where: { certificationPresetId: data.certificationPresetId, status: "COMPLETED" },
          select: { id: true, generatedQuestionCount: true },
        });
        await Promise.all(
          sources.map((src) =>
            prisma.ingestionSource.update({
              where: { id: src.id },
              data: { generatedQuestionCount: src.generatedQuestionCount + result.savedCount },
            })
          )
        );
      }

      logger.info(
        { cert: data.certificationCode, ...result },
        "question-generation: done"
      );
    },
    {
      connection,
      concurrency: 1,
      limiter: { max: 3, duration: 60_000 },
      // Multiple domains x sub-batches x AI-call retries can push a run past several
      // minutes — BullMQ's 30s default lock would otherwise mark it "stalled" mid-run.
      lockDuration: 600_000,
    }
  );
}
