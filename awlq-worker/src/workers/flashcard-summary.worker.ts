import { Worker } from "bullmq";
import { connection, FlashcardSummaryJobData } from "../queues/index.js";
import { prisma } from "../prisma.js";
import { callAI } from "../ai.js";
import { extractJsonObject } from "../shared/ingestion-pipeline.js";
import { logger } from "../shared/logger.js";

const FRONT_MAX_LENGTH = 300;
const HINT_MAX_LENGTH = 300;
const STATEMENT_PROMPT_LIMIT = 6000;
const EXPLANATION_PROMPT_LIMIT = 4000;

type OptionLetter = "A" | "B" | "C" | "D" | "E";
const OPTION_LETTERS: readonly OptionLetter[] = ["A", "B", "C", "D", "E"];

function isOptionLetter(value: unknown): value is OptionLetter {
  return typeof value === "string" && (OPTION_LETTERS as readonly string[]).includes(value);
}

/** The correct option letter(s) — `correctOptions` (multi) wins over `correctOption` (single) when present. */
function resolveCorrectLetters(correctOption: string, correctOptions: unknown): OptionLetter[] {
  if (Array.isArray(correctOptions)) {
    const letters = correctOptions.filter(isOptionLetter);
    if (letters.length > 0) return letters;
  }
  return isOptionLetter(correctOption) ? [correctOption] : [];
}

type QuestionExplanationSource = {
  statement: string;
  correctOption: string;
  correctOptions: unknown;
  cachedExplainSummary: string | null;
  explanationA: string | null;
  explanationB: string | null;
  explanationC: string | null;
  explanationD: string | null;
  explanationE: string | null;
  cachedExplainA: string | null;
  cachedExplainB: string | null;
  cachedExplainC: string | null;
  cachedExplainD: string | null;
  cachedExplainE: string | null;
};

/**
 * Explanation text the AI prompt gets, in priority order: the question's
 * own cached summary, then the per-letter explanation(s) of the correct
 * option(s) (falling back to the cached one), then nothing.
 */
function buildExplanationSource(question: QuestionExplanationSource): string | null {
  if (question.cachedExplainSummary) return question.cachedExplainSummary;

  const letters = resolveCorrectLetters(question.correctOption, question.correctOptions);
  const explanationByLetter: Record<OptionLetter, string | null> = {
    A: question.explanationA ?? question.cachedExplainA,
    B: question.explanationB ?? question.cachedExplainB,
    C: question.explanationC ?? question.cachedExplainC,
    D: question.explanationD ?? question.cachedExplainD,
    E: question.explanationE ?? question.cachedExplainE,
  };
  const parts = letters.map((letter) => explanationByLetter[letter]).filter((text): text is string => Boolean(text));

  return parts.length > 0 ? parts.join("\n\n") : null;
}

function truncate(text: string, limit: number): string {
  return text.length > limit ? text.slice(0, limit) : text;
}

function buildSummaryPrompt(statement: string, explanation: string | null): string {
  return `Você é um assistente que resume questões de certificação AWS em flashcards de estudo, em pt-BR.

ENUNCIADO DA QUESTAO:
${truncate(statement, STATEMENT_PROMPT_LIMIT)}
${explanation ? `\nEXPLICACAO DA RESPOSTA CORRETA:\n${truncate(explanation, EXPLANATION_PROMPT_LIMIT)}\n` : ""}
TAREFA:
- "front": reformule o CONCEITO CENTRAL da questão como uma pergunta ou cenário conciso, em no máximo 280 caracteres. Não copie código, ARNs longos, base64 ou outros valores codificados. Não revele a resposta correta.
- "hint": um resumo da explicação em no máximo 280 caracteres, ou null se não houver explicação. Não pode conter a resposta literal.

Retorne APENAS JSON válido, sem texto antes ou depois:
{"front": "...", "hint": "... ou null"}`;
}

type SummaryResult = { front?: unknown; hint?: unknown };

async function summarizeWithAI(statement: string, explanation: string | null): Promise<SummaryResult | null> {
  const prompt = buildSummaryPrompt(statement, explanation);
  // callAI throws on network/HTTP failure — that's intentional, it propagates
  // so BullMQ's attempts: 2 retries the job. Only a malformed/missing JSON
  // response is treated as "nothing to apply" below (retrying won't help).
  const response = await callAI(prompt, "WORKER_FLASHCARD_SUMMARY");
  const jsonStr = extractJsonObject(response);
  if (!jsonStr) return null;
  try {
    return JSON.parse(jsonStr) as SummaryResult;
  } catch {
    return null;
  }
}

function sanitizeHint(hint: unknown): string | null {
  if (typeof hint !== "string") return null;
  const trimmed = hint.trim();
  if (!trimmed) return null;
  return trimmed.length > HINT_MAX_LENGTH ? `${trimmed.slice(0, HINT_MAX_LENGTH - 1)}…` : trimmed;
}

function sanitizeFront(front: unknown): string | null {
  if (typeof front !== "string") return null;
  const trimmed = front.trim();
  if (!trimmed || trimmed.length > FRONT_MAX_LENGTH) return null;
  return trimmed;
}

/**
 * Processes one `flashcard-summary` job (F5.3 addendum §5.5). Exported
 * separately from `createFlashcardSummaryWorker` so it can be unit-tested
 * without going through BullMQ.
 */
export async function processFlashcardSummaryJob(data: FlashcardSummaryJobData): Promise<void> {
  const { flashcardId, userId, questionId, interimFront } = data;

  // userId is filtered here too (defense in depth — the final updateMany
  // is the real IDOR guard, AC-F53-08) and the front compare-and-set is the
  // implicit "still pending" check: if the user edited or deleted the card
  // already, there's nothing to do and no AI call is wasted.
  const card = await prisma.flashcard.findFirst({
    where: { id: flashcardId, userId },
    select: { front: true, hint: true },
  });
  if (!card || card.front !== interimFront) {
    logger.info({ flashcardId }, "flashcard-summary: card missing or already edited, skipping");
    return;
  }

  const question = await prisma.studyQuestion.findUnique({
    where: { id: questionId },
    select: {
      statement: true,
      correctOption: true,
      correctOptions: true,
      cachedExplainSummary: true,
      explanationA: true,
      explanationB: true,
      explanationC: true,
      explanationD: true,
      explanationE: true,
      cachedExplainA: true,
      cachedExplainB: true,
      cachedExplainC: true,
      cachedExplainD: true,
      cachedExplainE: true,
    },
  });
  if (!question) {
    logger.warn({ flashcardId, questionId }, "flashcard-summary: source question not found, skipping");
    return;
  }

  const explanationSource = buildExplanationSource(question);
  const result = await summarizeWithAI(question.statement, explanationSource);
  if (!result) {
    logger.warn({ flashcardId }, "flashcard-summary: AI returned no valid JSON, keeping interim front");
    return;
  }

  const validFront = sanitizeFront(result.front);
  const validHint = card.hint === null ? sanitizeHint(result.hint) : null; // never overwrites a user-set hint

  const updateData: { front?: string; hint?: string } = {};
  if (validFront) updateData.front = validFront;
  if (validHint) updateData.hint = validHint;

  if (Object.keys(updateData).length === 0) {
    logger.info({ flashcardId }, "flashcard-summary: nothing valid to apply, keeping interim front");
    return;
  }

  // Compare-and-set: this is the only "pending" check that matters — if the
  // card no longer has the interim front (user edited it meanwhile, or this
  // job is a stale retry that already applied), the update is a no-op.
  const where: { id: string; userId: string; front: string; hint?: null } = {
    id: flashcardId,
    userId,
    front: interimFront,
  };
  if (updateData.hint !== undefined) where.hint = null;

  const { count } = await prisma.flashcard.updateMany({ where, data: updateData });
  logger.info({ flashcardId, count }, "flashcard-summary: done");
}

export function createFlashcardSummaryWorker(): Worker {
  return new Worker<FlashcardSummaryJobData>(
    "flashcard-summary",
    async (job) => {
      await processFlashcardSummaryJob(job.data);
    },
    {
      connection,
      concurrency: 1,
      limiter: { max: 5, duration: 60_000 },
    },
  );
}
