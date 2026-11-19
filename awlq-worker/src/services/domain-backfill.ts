import { callAI } from "../ai.js";
import { prisma } from "../prisma.js";
import { logger } from "../shared/logger.js";

function parseDomainId(response: string, domainIds: Set<string>): string {
  const candidate = response.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  let value: unknown;
  try {
    value = JSON.parse(candidate);
  } catch {
    value = candidate;
  }
  const id = typeof value === "string" ? value :
    value && typeof value === "object" && "domainId" in value ? (value as { domainId: unknown }).domainId : null;
  if (typeof id !== "string" || !domainIds.has(id)) throw new Error("AI returned an unknown domainId");
  return id;
}

export async function backfillQuestionDomains(certificationPresetId?: string): Promise<void> {
  const certifications = await prisma.certificationPreset.findMany({
    where: { active: true, ...(certificationPresetId ? { id: certificationPresetId } : {}) },
    select: {
      id: true,
      code: true,
      blueprintDomains: {
        where: { active: true },
        select: { id: true, domainName: true, subTopics: true },
      },
    },
  });

  for (const cert of certifications) {
    if (cert.blueprintDomains.length === 0) {
      logger.warn({ certificationPresetId: cert.id, certificationCode: cert.code }, "domain-backfill: pending, no active ExamBlueprintDomain");
      continue;
    }
    const domains = cert.blueprintDomains.map((domain) => ({
      id: domain.id,
      domainName: domain.domainName,
      subTopics: Array.isArray(domain.subTopics) ? domain.subTopics : [],
    }));
    const validIds = new Set(domains.map(({ id }) => id));
    let cursor: string | undefined;
    let updated = 0;

    while (true) {
      const questions = await prisma.studyQuestion.findMany({
        where: { certificationPresetId: cert.id, domainId: null, ...(cursor ? { id: { gt: cursor } } : {}) },
        orderBy: { id: "asc" },
        take: 20,
        select: { id: true, statement: true, topic: true },
      });
      if (questions.length === 0) break;

      for (const question of questions) {
        try {
          const response = await callAI(
            `Choose the single best matching exam domain for this question. Return only JSON: {"domainId":"..."}. Use one of the listed IDs.\nDomains: ${JSON.stringify(domains)}\nQuestion: ${question.statement}\nExisting topic: ${question.topic}`,
            "WORKER_DOMAIN_BACKFILL",
          );
          const domainId = parseDomainId(response, validIds);
          const result = await prisma.studyQuestion.updateMany({
            where: { id: question.id, domainId: null },
            data: { domainId },
          });
          updated += result.count;
        } catch (err) {
          // ponytail: skip and move on, one bad AI response shouldn't abort the whole batch
          logger.warn({ err, questionId: question.id, certificationCode: cert.code }, "domain-backfill: failed for question, skipping");
        }
      }
      cursor = questions[questions.length - 1]!.id;
    }
    logger.info({ certificationPresetId: cert.id, certificationCode: cert.code, updated }, "domain-backfill: completed");
  }
}
