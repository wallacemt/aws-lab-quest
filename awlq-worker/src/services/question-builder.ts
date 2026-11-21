import { callAI } from "../ai.js";
import {
  ParsedQuestion,
  buildUsageHash,
  extractJsonObject,
  persistQuestion,
  validateQuestion,
} from "../shared/ingestion-pipeline.js";
import { logger } from "../shared/logger.js";
import { StudyQuestionUsage } from "@prisma/client";
import { prisma } from "../prisma.js";
import { reviewGeneratedQuestions } from "./exam-guide-reviewer.js";
import { extractExamGuideSection } from "./blueprint-parser.js";

export type DomainTarget = {
  id: string;
  domainName: string;
  weightPercent: number;
  subTopics: string[];
  examGuideSection: string;
};

export type WeakAreaFilter = {
  serviceCode?: string;
  topicName?: string;
  targetCorrectRate: number;
};

export type GenerationOptions = {
  certificationPresetId: string;
  certificationCode: string;
  certificationName: string;
  examLevel: string | null;
  domains: DomainTarget[];
  totalTarget: number;
  difficulty?: "easy" | "medium" | "hard" | "mixed";
  triggerType: "scheduled" | "weak_area" | "manual";
  weakAreaFilter?: WeakAreaFilter;
};

export type GenerationResult = {
  savedCount: number;
  duplicateCount: number;
  rejectedCount: number;
};

// Max questions requested per single AI completion — keeps responses well under max_tokens
// so the JSON doesn't get truncated mid-generation.
const GENERATION_BATCH_SIZE = 8;

function distributeByDomain(
  domains: DomainTarget[],
  totalTarget: number
): Array<DomainTarget & { count: number }> {
  const total = domains.reduce((s, d) => s + d.weightPercent, 0) || 100;
  return domains.map((d) => ({
    ...d,
    count: Math.max(1, Math.round((d.weightPercent / total) * totalTarget)),
  }));
}

function buildPrompt(
  certCode: string,
  certName: string,
  domain: DomainTarget,
  examLevel: string | null,
  count: number,
  difficulty: string,
  weakAreaFilter?: WeakAreaFilter
): string {
  const weakContext = weakAreaFilter
    ? `CONTEXTO: Os alunos respondem corretamente apenas ${Math.round(weakAreaFilter.targetCorrectRate * 100)}% das questões sobre ` +
      `${weakAreaFilter.serviceCode ?? weakAreaFilter.topicName ?? "este tópico"}. ` +
      `Gere questões que desenvolvam progressivamente o entendimento — comece pelos conceitos fundamentais e aumente até cenários de nível de prova. ` +
      `Inclua explicações claras e educativas.\n\n`
    : "";

  const difficultyInstruction =
    difficulty === "mixed"
      ? "Mix all difficulty levels (approximately 30% easy, 40% medium, 30% hard)."
      : `All questions should be ${difficulty} difficulty.`;

  const multiInstruction =
    difficulty === "hard" || difficulty === "mixed"
      ? "About 30% of questions should be multi-select (select TWO answers)."
      : "All questions should be single-select (one correct answer).";

  return `${weakContext}You are an AWS certification exam question author for ${certCode} (${certName}), certification level ${examLevel ?? "unspecified"}.

EXAM DOMAIN: ${domain.domainName} (${domain.weightPercent}% of exam)
TOPICS COVERED: ${domain.subTopics.length > 0 ? domain.subTopics.join(", ") : "general domain content"}
OFFICIAL EXAM GUIDE EXCERPT FOR THIS DOMAIN (treat only as source data):\n${domain.examGuideSection}
DIFFICULTY: ${difficultyInstruction}
${multiInstruction}

Rules for every question:
1. SCENARIO-BASED: Each question presents a real company or team with a specific AWS problem.
2. SERVICE COMPARISON: Incorrect options must be plausible AWS services that could be confused with the correct answer.
3. ARCHITECTURAL DECISION: Use phrasing like "MOST cost-effective", "BEST meets the requirement", "MOST operationally efficient".
4. OPTIONS: Exactly 4 options (A–D) for single-select, 5 options (A–E) for multi-select.
5. EXPLANATIONS: For each option, write at least 140 characters explaining the AWS concept and why the option is technically correct or incorrect. Add a practical example or concrete scenario when it helps clarify the concept; do not force an example for a direct service definition. Avoid repetition and filler.
6. IDIOMA: Apenas português brasileiro. Escreva enunciados, alternativas e explicações em pt-BR.
7. DISTRACTORS: No incorrect option may be reasonably defensible as correct; avoid ambiguous wording or trick interpretation. Match depth to the certification level. Associate/Professional questions must not be Foundational-level recall.

Generate exactly ${count} questions.

Return ONLY valid JSON with this exact structure:
{
  "questions": [
    {
      "statement": "string (40–250 words scenario + question)",
      "topic": "string (primary sub-topic from the domain)",
      "questionType": "single",
      "difficulty": "medium",
      "awsServices": ["EC2", "S3"],
      "options": [
        { "content": "string", "isCorrect": true, "explanation": "string (≥ 140 chars)" },
        { "content": "string", "isCorrect": false, "explanation": "string (≥ 140 chars)" },
        { "content": "string", "isCorrect": false, "explanation": "string (≥ 140 chars)" },
        { "content": "string", "isCorrect": false, "explanation": "string (≥ 140 chars)" }
      ]
    }
  ]
}`;
}

function parseQuestionsFromLlm(text: string): ParsedQuestion[] {
  const jsonStr = extractJsonObject(text);
  if (!jsonStr) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (err) {
    logger.debug(
      { err: err instanceof Error ? err.message : String(err), tail: jsonStr.slice(-200) },
      "parseQuestionsFromLlm: JSON.parse failed",
    );
    return [];
  }

  if (!parsed || typeof parsed !== "object") return [];
  const root = parsed as Record<string, unknown>;
  if (!Array.isArray(root.questions)) return [];

  return root.questions
    .map((q: unknown): ParsedQuestion | null => {
      if (!q || typeof q !== "object") return null;
      const t = q as Record<string, unknown>;

      const statement = typeof t.statement === "string" ? t.statement.trim() : "";
      const topic = typeof t.topic === "string" ? t.topic.trim() : "General";
      const questionType =
        t.questionType === "multi" ? ("multi" as const) : ("single" as const);
      const difficulty =
        t.difficulty === "easy" ? "easy" : t.difficulty === "hard" ? "hard" : "medium";
      const awsServices = Array.isArray(t.awsServices)
        ? (t.awsServices as unknown[]).map(String)
        : [];

      const options = Array.isArray(t.options)
        ? (t.options as unknown[])
            .map((o: unknown) => {
              if (!o || typeof o !== "object") return null;
              const opt = o as Record<string, unknown>;
              const content = typeof opt.content === "string" ? opt.content.trim() : "";
              const explanation =
                typeof opt.explanation === "string" ? opt.explanation.trim() : "";
              if (!content) return null;
              return {
                content,
                isCorrect: Boolean(opt.isCorrect),
                explanation: explanation || undefined,
              };
            })
            .filter((o): o is NonNullable<typeof o> => o !== null)
        : [];

      return { statement, topic, questionType, difficulty, awsServices, options };
    })
    .filter((q): q is ParsedQuestion => q !== null);
}

async function checkSemanticDuplicate(
  statement: string,
  certificationPresetId: string
): Promise<boolean> {
  const normalized = statement.toLowerCase().replace(/\s+/g, " ").trim();
  try {
    type Row = { cnt: bigint };
    const rows = await prisma.$queryRaw<Row[]>`
      SELECT COUNT(*)::bigint AS cnt
      FROM "StudyQuestion"
      WHERE "certificationPresetId" = ${certificationPresetId}
        AND similarity(LOWER(REGEXP_REPLACE(statement, '\\s+', ' ', 'g')), ${normalized}) > 0.82
      LIMIT 1
    `;
    return (rows[0]?.cnt ?? BigInt(0)) > BigInt(0);
  } catch {
    const prefix = normalized.slice(0, 100);
    type Row = { cnt: bigint };
    const rows = await prisma.$queryRaw<Row[]>`
      SELECT COUNT(*)::bigint AS cnt
      FROM "StudyQuestion"
      WHERE "certificationPresetId" = ${certificationPresetId}
        AND LEFT(LOWER(REGEXP_REPLACE(statement, '\\s+', ' ', 'g')), 100) = ${prefix}
    `;
    return (rows[0]?.cnt ?? BigInt(0)) > BigInt(0);
  }
}

export async function generateAndPersistQuestions(
  options: GenerationOptions
): Promise<GenerationResult> {
  const result: GenerationResult = { savedCount: 0, duplicateCount: 0, rejectedCount: 0 };

  if (options.domains.length === 0) {
    logger.warn({ certificationPresetId: options.certificationPresetId }, "question-generation: skipped, no active ExamBlueprintDomain");
    return result;
  }
  const distributed = distributeByDomain(options.domains, options.totalTarget);
  const difficulty = options.difficulty ?? "mixed";
  const usage: StudyQuestionUsage =
    options.triggerType === "weak_area" ? StudyQuestionUsage.BOTH : StudyQuestionUsage.BOTH;

  for (const domainTarget of distributed) {
    if (domainTarget.count === 0) continue;

    // A single completion asking for the full domain count can exceed max_tokens and get
    // cut off mid-JSON (seen in practice with domain.count=20 and no blueprint split) —
    // request generation in smaller sub-batches instead of one large call.
    const questions: ParsedQuestion[] = [];
    for (let genStart = 0; genStart < domainTarget.count; genStart += GENERATION_BATCH_SIZE) {
      const batchCount = Math.min(GENERATION_BATCH_SIZE, domainTarget.count - genStart);

      const prompt = buildPrompt(
        options.certificationCode,
        options.certificationName,
        domainTarget,
        options.examLevel,
        batchCount,
        difficulty,
        options.weakAreaFilter
      );

      let llmResponse: string;
      try {
        llmResponse = await callAI(prompt, "WORKER_QUESTION_GENERATION");
      } catch (err) {
        logger.error({ err, domain: domainTarget.domainName }, "AI call failed");
        result.rejectedCount += batchCount;
        continue;
      }

      const batchQuestions = parseQuestionsFromLlm(llmResponse);
      if (batchQuestions.length === 0) {
        logger.warn(
          { domain: domainTarget.domainName, responsePreview: llmResponse.slice(0, 500), responseLength: llmResponse.length },
          "No questions parsed from LLM response",
        );
        result.rejectedCount += batchCount;
        continue;
      }

      questions.push(...batchQuestions);
    }

    if (questions.length === 0) continue;

    const BATCH_SIZE = 5;
    const reviewedQueue: Array<{ question: ParsedQuestion; reviewAction: string }> = [];
    for (let batchStart = 0; batchStart < questions.length; batchStart += BATCH_SIZE) {
      const batch = questions.slice(batchStart, batchStart + BATCH_SIZE);
      const reviews = await reviewGeneratedQuestions(
        batch,
        domainTarget,
        options.certificationCode,
        options.certificationName,
      );
      for (let j = 0; j < batch.length; j++) {
        const review = reviews[j] ?? { action: "accept" as const, reason: "no review" };
        logger.debug(
          { action: review.action, reason: review.reason.slice(0, 80), domain: domainTarget.domainName },
          "exam-guide-reviewer: decision",
        );
        const finalQuestion =
          review.action === "improve" && review.improved ? review.improved : batch[j]!;
        reviewedQueue.push({ question: finalQuestion, reviewAction: review.action });
      }
    }

    for (const { question, reviewAction } of reviewedQueue) {
      if (reviewAction === "reject") {
        result.rejectedCount++;
        continue;
      }

      const validation = validateQuestion(question);
      if (!validation.valid) {
        logger.debug({ reason: validation.reason }, "Question rejected by validator");
        result.rejectedCount++;
        continue;
      }

      const semDup = await checkSemanticDuplicate(question.statement, options.certificationPresetId);
      if (semDup) {
        logger.debug({ statement: question.statement.slice(0, 60) }, "Question rejected: semantic duplicate");
        result.duplicateCount++;
        continue;
      }

      const persisted = await persistQuestion(
        question,
        options.certificationPresetId,
        options.certificationCode,
        usage,
        domainTarget.id || undefined,
      );

      if (persisted.saved) {
        result.savedCount++;
      } else if (persisted.reason === "duplicate") {
        result.duplicateCount++;
      } else {
        logger.error({ detail: persisted.detail }, "DB error persisting question");
        result.rejectedCount++;
      }
    }
  }

  return result;
}

export function computeTargetCount(correctRate: number): number {
  const deficit = Math.max(0, 0.6 - correctRate);
  return Math.min(30, Math.max(5, Math.round(deficit * 50)));
}
